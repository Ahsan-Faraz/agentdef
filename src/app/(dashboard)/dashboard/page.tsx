import type { Metadata } from "next";
import { OverviewView } from "@/components/alpha/overview";

export const metadata: Metadata = { title: "Overview" };

export default function DashboardPage() {
  return <OverviewView />;
}
