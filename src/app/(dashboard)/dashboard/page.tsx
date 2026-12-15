import type { Metadata } from "next";
import { OverviewView } from "@/components/alpha/overview";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return <OverviewView />;
}
