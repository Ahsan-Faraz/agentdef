"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, Settings as SettingsIcon, X } from "lucide-react";
import { useHeartbeat } from "@/components/alpha/live";
import { Logo, LogoMark } from "@/components/logo";
import { modeInfo } from "@/data/alpha";
import { useAlpha } from "@/hooks/use-alpha";
import { useSidebar } from "@/hooks/use-sidebar";
import { dashboardNav, settingsNav } from "@/lib/dashboard-nav";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { collapsed, mobileOpen, toggleCollapsed, closeMobile } = useSidebar();
  const alpha = useAlpha();
  const hb = useHeartbeat();

  // Esc closes the drawer; Ctrl/⌘+B toggles the rail; G then 1–5 jumps between pages.
  useEffect(() => {
    let g = 0;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      if (e.key === "Escape") closeMobile();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleCollapsed();
        return;
      }
      if (e.key.toLowerCase() === "g") {
        g = Date.now();
        return;
      }
      const n = Number(e.key);
      if (Date.now() - g < 1200 && n >= 1 && n <= dashboardNav.length) router.push(dashboardNav[n - 1].href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeMobile, toggleCollapsed, router]);

  return (
    <>
      <div onClick={closeMobile} aria-hidden className={cn("fixed inset-0 z-40 bg-black/70 transition-opacity duration-300 lg:hidden", mobileOpen ? "opacity-100" : "pointer-events-none opacity-0")} />
      <aside
        aria-label="Console navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-line bg-bg transition-[transform,width] duration-300 ease-[var(--ease-out-quint)]",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          "lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:translate-x-0",
          collapsed ? "lg:w-[68px]" : "lg:w-60",
        )}
      >
        <div className={cn("flex h-16 shrink-0 items-center justify-between border-b border-line px-5", collapsed && "lg:justify-center lg:px-0")}>
          <span className={cn(collapsed && "lg:hidden")}>
            <Logo href="/" />
          </span>
          <Link href="/" className={cn("hidden", collapsed && "lg:block")} aria-label="Aegis home">
            <LogoMark />
          </Link>
          <button onClick={toggleCollapsed} className={cn("hidden size-8 place-items-center rounded-md text-faint hover:text-fg lg:grid", collapsed && "lg:hidden")} aria-label="Collapse sidebar" title="Collapse (Ctrl+B)">
            <PanelLeftClose className="size-[17px]" strokeWidth={1.6} />
          </button>
          <button onClick={closeMobile} className="grid size-8 place-items-center text-subtle hover:text-fg lg:hidden" aria-label="Close menu">
            <X className="size-5" />
          </button>
        </div>

        <p className={cn("eyebrow px-5 pt-6 pb-2", collapsed && "lg:sr-only")}>Alpha Shield · lab</p>
        <nav className={cn("flex-1 overflow-y-auto px-3", collapsed && "lg:px-2.5 lg:pt-4")}>
          <ul className="space-y-0.5">
            {dashboardNav.map((item, i) => {
              const Icon = item.icon;
              const active = item.href === pathname;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={closeMobile}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex h-10 items-center gap-3 rounded-[8px] px-2.5 text-[14px] transition-colors",
                      collapsed && "lg:justify-center lg:px-0",
                      active ? "bg-surface-2 text-fg" : "text-muted hover:bg-surface hover:text-fg",
                    )}
                  >
                    {active && <span className="absolute top-2.5 bottom-2.5 -left-3 w-[2px] rounded-r bg-fg" />}
                    <Icon className={cn("size-[17px] shrink-0", active ? "text-fg" : "text-faint group-hover:text-muted")} strokeWidth={1.7} />
                    <span className={cn("truncate", collapsed && "lg:sr-only")}>{item.label}</span>
                    <kbd className={cn("ml-auto font-mono text-[11.5px] text-faint opacity-0 transition-opacity group-hover:opacity-100", collapsed && "lg:hidden")}>G {i + 1}</kbd>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={cn("px-3 pb-1", collapsed && "lg:px-2.5")}>
          <Link
            href={settingsNav.href}
            onClick={closeMobile}
            aria-current={pathname === settingsNav.href ? "page" : undefined}
            title={collapsed ? settingsNav.label : undefined}
            className={cn(
              "group relative flex h-10 items-center gap-3 rounded-[8px] px-2.5 text-[14px] transition-colors",
              collapsed && "lg:justify-center lg:px-0",
              pathname === settingsNav.href ? "bg-surface-2 text-fg" : "text-muted hover:bg-surface hover:text-fg",
            )}
          >
            {pathname === settingsNav.href && <span className="absolute top-2.5 bottom-2.5 -left-3 w-[2px] rounded-r bg-fg" />}
            <SettingsIcon className={cn("size-[17px] shrink-0 transition-transform duration-500 group-hover:rotate-90", pathname === settingsNav.href ? "text-fg" : "text-faint group-hover:text-muted")} strokeWidth={1.7} />
            <span className={cn("truncate", collapsed && "lg:sr-only")}>{settingsNav.label}</span>
          </Link>
        </div>

        <div className={cn("m-3 rounded-[10px] border border-line p-4", collapsed && "lg:hidden")}>
          <p className={cn("flex items-center gap-2 text-[13px] font-semibold", hb.stalled ? "text-threat" : "text-fg")}>
            <span className={cn("size-1.5 rounded-full", hb.stalled ? "bg-threat" : "beat bg-ok")} />
            {hb.stalled ? "Agent stalled" : "Agent watching"}
          </p>
          <dl className="mt-3 grid grid-cols-3 gap-2 font-mono text-[11.5px]">
            <div>
              <dt className="text-faint">mode</dt>
              <dd className="mt-0.5 text-fg">{modeInfo[alpha.mode].label}</dd>
            </div>
            <div>
              <dt className="text-faint">blocked</dt>
              <dd className="mt-0.5 text-fg num">{alpha.kpis.blocked}</dd>
            </div>
            <div>
              <dt className="text-faint">pending</dt>
              <dd className={cn("mt-0.5 num", alpha.kpis.pending ? "text-wait" : "text-fg")}>{alpha.kpis.pending}</dd>
            </div>
          </dl>
        </div>

        {collapsed && (
          <div className="hidden px-2.5 pb-2.5 lg:block">
            <button onClick={toggleCollapsed} className="grid h-10 w-full place-items-center rounded-[8px] border border-line text-faint hover:text-fg" aria-label="Expand sidebar" title="Expand (Ctrl+B)">
              <PanelLeftOpen className="size-[17px]" strokeWidth={1.6} />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
