"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, Bell, Menu, Search, X } from "lucide-react";
import { SeverityTag } from "@/components/alpha/ui";
import { ruleInfo } from "@/data/alpha";
import { dashboardNav, settingsNav } from "@/lib/dashboard-nav";
import { ago, useAlpha } from "@/hooks/use-alpha";
import { useSidebar } from "@/hooks/use-sidebar";
import { setSearch, useSearch } from "@/hooks/use-ui";
import { cn } from "@/lib/utils";

export function Topbar() {
  const { openMobile } = useSidebar();
  const q = useSearch();
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const page = [...dashboardNav, settingsNav].find((n) => n.href === pathname)?.label ?? "Console";

  // "/" focuses search, like most security consoles
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(t.tagName)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-xl sm:px-6">
      <button onClick={openMobile} className="grid size-9 place-items-center rounded-[8px] border border-line text-muted hover:text-fg lg:hidden" aria-label="Open menu">
        <Menu className="size-[17px]" />
      </button>

      <p className="hidden items-center gap-2 font-mono text-[12px] text-subtle md:flex">
        console <span className="text-faint">/</span> <span className="text-fg">{page.toLowerCase()}</span>
      </p>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (pathname !== "/dashboard/detections") router.push("/dashboard/detections");
        }}
        className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-[8px] border border-line bg-surface pr-1.5 pl-3 text-[13.5px] text-subtle transition-colors focus-within:border-faint sm:max-w-sm md:ml-6"
      >
        <Search className="size-4 shrink-0" strokeWidth={1.7} />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search alerts, IPs, assets"
          aria-label="Search detections"
          className="w-full min-w-0 bg-transparent text-fg outline-none placeholder:text-subtle"
        />
        {q ? (
          <button type="button" onClick={() => setSearch("")} className="grid size-6 shrink-0 place-items-center rounded text-subtle hover:text-fg" aria-label="Clear search">
            <X className="size-3.5" />
          </button>
        ) : (
          <kbd className="hidden shrink-0 rounded border border-line px-1.5 font-mono text-[11.5px] text-faint sm:block">/</kbd>
        )}
      </form>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <span className="hidden font-mono text-[12px] text-subtle xl:block">lab run · 10 Dec 2026</span>
        <Notifications />
        <AccountMenu />
      </div>
    </header>
  );
}

/* ---------------- popover helper ---------------- */

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

const panel = "panel swap absolute right-0 top-11 z-50 w-[min(360px,calc(100vw-2rem))] p-1.5 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.8)]";

function Notifications() {
  const s = useAlpha();
  const { open, setOpen, ref } = usePopover();
  const [seen, setSeen] = useState(0);
  const unseen = Math.max(0, s.kpis.alerts - seen);
  const latest = s.alerts.slice(0, 5);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => {
          setOpen(!open);
          setSeen(s.kpis.alerts);
        }}
        className="relative grid size-9 place-items-center rounded-[8px] border border-line text-muted transition-colors hover:text-fg"
        aria-label={`Notifications${unseen && seen ? `, ${unseen} new` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell className="size-4" strokeWidth={1.7} />
        {(seen === 0 || unseen > 0) && <span className="absolute top-2 right-2 size-1.5 rounded-full bg-threat" />}
      </button>
      {open && (
        <div role="dialog" aria-label="Latest alerts" className={panel}>
          <p className="flex items-center justify-between px-3 pt-2 pb-2.5 text-[13.5px] font-semibold text-fg">
            Latest alerts
            <span className="text-[12px] font-normal text-wait">{s.kpis.pending} awaiting approval</span>
          </p>
          <ul>
            {latest.map((a) => (
              <li key={a.incident_id}>
                <Link href={`/dashboard/detections?alert=${encodeURIComponent(a.incident_id)}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-[8px] px-3 py-2.5 hover:bg-surface-2">
                  <SeverityTag severity={a.severity} compact />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] text-fg">{ruleInfo[a.rule_id].name}</span>
                    <span className="block truncate font-mono text-[11.5px] text-subtle">{a.src_ip}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[11.5px] text-subtle">{ago(a.alerted_at, s.now)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/dashboard/detections" onClick={() => setOpen(false)} className="mt-1 flex h-9 items-center justify-center gap-1.5 rounded-[8px] border-t border-line text-[12.5px] text-muted hover:text-fg">
            All detections <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

function AccountMenu() {
  const { open, setOpen, ref } = usePopover();
  const item = "flex h-9 items-center rounded-[8px] px-3 text-[13.5px] text-muted hover:bg-surface-2 hover:text-fg";
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-fg text-[12px] font-bold text-bg", open && "ring-2 ring-fg/30 ring-offset-2 ring-offset-bg")}
        aria-label="Account menu"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        AC
      </button>
      {open && (
        <div role="menu" className={cn(panel, "w-60")}>
          <div className="px-3 pt-2 pb-3">
            <p className="text-[13.5px] font-semibold text-fg">Analyst</p>
            <p className="text-[12px] text-subtle">Lab workspace · demo data</p>
          </div>
          <Link role="menuitem" href="/dashboard/response" onClick={() => setOpen(false)} className={item}>
            Response settings
          </Link>
          <Link role="menuitem" href="/dashboard/coverage" onClick={() => setOpen(false)} className={item}>
            Sensor & coverage
          </Link>
          <Link role="menuitem" href="/" className={item}>
            Back to website
          </Link>
        </div>
      )}
    </div>
  );
}
