import type { Metadata } from "next";
import { CoverageView } from "@/components/alpha/coverage";

export const metadata: Metadata = { title: "Sensor & coverage" };

export default function CoveragePage() {
  return <CoverageView />;
}
