import { Suspense } from "react";
import type { Metadata } from "next";
import { DetectionsView } from "@/components/alpha/detections";

export const metadata: Metadata = { title: "Detections" };

export default function DetectionsPage() {
  // DetectionsView reads ?alert= to open the detail drawer
  return (
    <Suspense>
      <DetectionsView />
    </Suspense>
  );
}
