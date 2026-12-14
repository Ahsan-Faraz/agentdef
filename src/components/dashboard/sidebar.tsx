"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Logo, LogoMark } from "@/components/logo";
import { useSidebar } from "@/hooks/use-sidebar";
import { useHeartbeat } from "@/components/alpha/live";
import { modeInfo } from "@/data/alpha";
import { useAlpha } from "@/hooks/use-alpha";
import { dashboardNav, type DashboardNavItem } from "@/lib/dashboard-nav";
import { cn } from "@/lib/utils";

function NavLink({ item, active, collapsed, onNavigate }: { item: DashboardNavItem; active: boolean; collapsed: boolean; onNavigate: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(
        "group relative flex h-11 items-center gap-3 rounded-2xl px-3 text-sm transition-colors",
        collapsed && "lg:justify-center lg:px-0",
        active ? "clay-raised text-fg" : "text-muted hover:bg-white/[0.035] hover:text-fg",
      )}
    >
      <span
        className={cn("grid size-7 shrink-0 place-items-center rounded-[10px] transition-colors", active ? "clay-pebble" : "text-subtle group-hover:text-muted")}
        style={active ? { ["--tone" as string]: "#5b7cfa" } : undefined}
      >
        <Icon className="size-[17px]" strokeWidth={1.8} />
      </span>
      <span className={cn("truncate", collapsed && "lg:sr-only")}>{item.label}</span>
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { collapsed, mobileOpen, toggleCollapsed, closeMobile } = useSidebar();
  const alpha = useAlpha();
  const hb = useHeartbeat();

  // Esc closes the mobile drawer; Ctrl/⌘+B toggles the rail on desktop.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMobile();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleCollapsed();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeMobile, toggleCollapsed]);

  return (
    <>
      {/* mobile backdrop */}
      <div
        onClick={closeMobile}
        aria-hidden
        className={cn(
          "fixed inset-0 z-40 bg-black/60 transition-opacity duration-300 lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <aside
        aria-label="Dashboard navigation"
        className={cn(
          "clay fixed inset-y-0 left-0 z-50 flex w-72 flex-col !rounded-l-none transition-[transform,width] duration-300 ease-[cubic-bezier(.2,.7,.2,1)]",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          "lg:sticky lg:top-3 lg:z-auto lg:my-3 lg:ml-3 lg:h-[calc(100dvh-1.5rem)] lg:translate-x-0 lg:!rounded-3xl",
          collapsed ? "lg:w-[76px]" : "lg:w-64",
        )}
      >
        <div className={cn("flex h-16 shrink-0 items-center justify-between px-5", collapsed && "lg:justify-center lg:px-0")}>
          <span className={cn(collapsed && "lg:hidden")}>
            <Logo href="/" />
          </span>
          <Link href="/" className={cn("hidden", collapsed && "lg:block")} aria-label="Aegis AI home">
            <LogoMark />
          </Link>
          <button
            onClick={toggleCollapsed}
            className={cn("hidden size-8 place-items-center rounded-xl text-subtle hover:bg-white/[0.05] hover:text-fg lg:grid", collapsed && "lg:hidden")}
            aria-label="Collapse sidebar"
            title="Collapse (Ctrl+B)"
          >
            <PanelLeftClose className="size-[18px]" />
          </button>
          <button onClick={closeMobile} className="grid size-8 place-items-center rounded-md text-subtle hover:text-fg lg:hidden" aria-label="Close menu">
            <X className="size-5" />
          </button>
        </div>

        <p className={cn("mt-3 px-6 text-[11px] font-medium tracking-[0.16em] text-subtle uppercase", collapsed && "lg:sr-only")}>Alpha Shield</p>
        <nav className={cn("mt-2 flex-1 space-y-1 overflow-y-auto px-3", collapsed && "lg:px-3.5")}>
          {dashboardNav.map((item) => (
            <NavLink key={item.href} item={item} active={item.href === pathname} collapsed={collapsed} onNavigate={closeMobile} />
          ))}
        </nav>

        <div className={cn("clay-well m-3 rounded-2xl p-4", collapsed && "lg:hidden")}>
          <p className={cn("flex items-center gap-2 text-xs font-medium", hb.stalled ? "text-critical" : "text-fg")}>
            <span className={cn("size-1.5 rounded-full", hb.stalled ? "bg-critical" : "bg-ok")} />
            {hb.stalled ? "Agent stalled" : "Agent watching"}
          </p>
          <p className="mt-1 text-xs text-subtle">
            {modeInfo[alpha.mode].label} mode · {alpha.kpis.blocked} blocked · {alpha.kpis.pending} pending
          </p>
        </div>

        {collapsed && (
          <div className="hidden p-3 lg:block">
            <button
              onClick={toggleCollapsed}
              className="clay-raised grid h-10 w-full place-items-center rounded-2xl text-subtle hover:text-fg"
              aria-label="Expand sidebar"
              title="Expand (Ctrl+B)"
            >
              <PanelLeftOpen className="size-[18px]" />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
