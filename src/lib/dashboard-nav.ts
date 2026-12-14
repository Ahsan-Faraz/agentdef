import { LayoutDashboard, Network, Radar, ShieldBan, Siren, type LucideIcon } from "lucide-react";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/** Single source of truth for dashboard routes. */
export const dashboardNav: DashboardNavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Detections", href: "/dashboard/detections", icon: Siren },
  { label: "Response", href: "/dashboard/response", icon: ShieldBan },
  { label: "Network", href: "/dashboard/network", icon: Network },
  { label: "Sensor & coverage", href: "/dashboard/coverage", icon: Radar },
];
