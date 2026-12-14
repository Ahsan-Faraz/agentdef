import type { Metadata } from "next";
import { NetworkView } from "@/components/alpha/network";

export const metadata: Metadata = { title: "Network" };

export default function NetworkPage() {
  return <NetworkView />;
}
