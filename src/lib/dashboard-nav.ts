import { LayoutDashboard, Network, Radar, Settings, ShieldBan, Siren, type LucideIcon } from "lucide-react";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/** Single source of truth for dashboard routes. */
export const dashboardNav: DashboardNavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Detections", href: "/dashboard/detections", icon: Siren },
  { label: "Response", href: "/dashboard/response", icon: ShieldBan },
  { label: "Network", href: "/dashboard/network", icon: Network },
  { label: "Sensor & coverage", href: "/dashboard/coverage", icon: Radar },
];

/** Pinned to the bottom of the sidebar, apart from the page list. */
export const settingsNav: DashboardNavItem = { label: "Settings", href: "/dashboard/settings", icon: Settings };
