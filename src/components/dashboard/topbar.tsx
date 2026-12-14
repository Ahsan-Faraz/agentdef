"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, Bell, CalendarDays, Menu, Search, X } from "lucide-react";
import { SeverityTag } from "@/components/alpha/ui";
import { ruleInfo } from "@/data/alpha";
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
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 bg-[#111215]/85 px-4 backdrop-blur-md sm:h-[72px] sm:px-6">
      <button onClick={openMobile} className="clay-raised grid size-10 place-items-center rounded-2xl text-muted hover:text-fg lg:hidden" aria-label="Open menu">
        <Menu className="size-[18px]" />
      </button>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (pathname !== "/dashboard/detections") router.push("/dashboard/detections");
        }}
        className="clay-well flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full pr-1.5 pl-4 text-sm text-subtle focus-within:shadow-[inset_0_0_0_1.5px_rgb(91_124_250/0.6)] sm:max-w-sm"
      >
        <Search className="size-4 shrink-0" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search alerts, IPs, assets"
          aria-label="Search detections"
          className="w-full min-w-0 bg-transparent text-fg outline-none placeholder:text-subtle"
        />
        {q ? (
          <button type="button" onClick={() => setSearch("")} className="grid size-7 shrink-0 place-items-center rounded-full text-subtle hover:text-fg" aria-label="Clear search">
            <X className="size-3.5" />
          </button>
        ) : (
          <kbd className="hidden shrink-0 rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-subtle sm:block">/</kbd>
        )}
      </form>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <span className="hidden h-10 items-center gap-2 rounded-full px-3 text-xs text-subtle md:flex">
          <CalendarDays className="size-3.5" /> Lab run · 10 Dec 2026
        </span>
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

const panel = "clay absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-2rem))] !rounded-[20px] p-2";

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
        className="clay-raised relative grid size-10 place-items-center rounded-full text-muted hover:text-fg"
        aria-label={`Notifications${unseen && seen ? `, ${unseen} new` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell className="size-4" />
        {(seen === 0 || unseen > 0) && <span className="absolute top-2.5 right-2.5 size-1.5 rounded-full bg-critical" />}
      </button>
      {open && (
        <div role="dialog" aria-label="Latest alerts" className={panel}>
          <p className="flex items-center justify-between px-3 pt-2 pb-2.5 text-sm font-medium text-fg">
            Latest alerts
            <span className="text-xs font-normal text-subtle">{s.kpis.pending} awaiting approval</span>
          </p>
          <ul className="space-y-0.5">
            {latest.map((a) => (
              <li key={a.incident_id}>
                <Link
                  href={`/dashboard/detections?alert=${encodeURIComponent(a.incident_id)}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-white/[0.04]"
                >
                  <SeverityTag severity={a.severity} compact />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-fg">{ruleInfo[a.rule_id].name}</span>
                    <span className="block truncate font-mono text-xs text-subtle">{a.src_ip}</span>
                  </span>
                  <span className="shrink-0 text-xs text-subtle">{ago(a.alerted_at, s.now)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/dashboard/detections"
            onClick={() => setOpen(false)}
            className="clay-raised mt-2 flex h-10 items-center justify-center gap-1.5 rounded-2xl text-xs text-muted hover:text-fg"
          >
            All detections <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

function AccountMenu() {
  const { open, setOpen, ref } = usePopover();
  const item = "flex h-10 items-center rounded-2xl px-3 text-sm text-muted hover:bg-white/[0.04] hover:text-fg";
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn("clay-pebble grid size-10 shrink-0 place-items-center rounded-full text-xs font-medium", open && "ring-2 ring-brand/50")}
        aria-label="Account menu"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        AC
      </button>
      {open && (
        <div role="menu" className={cn(panel, "w-60")}>
          <div className="px-3 pt-2 pb-3">
            <p className="text-sm font-medium text-fg">Analyst</p>
            <p className="text-xs text-subtle">Lab workspace · demo data</p>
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
