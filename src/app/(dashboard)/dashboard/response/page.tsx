import type { Metadata } from "next";
import { ResponseView } from "@/components/alpha/response";

export const metadata: Metadata = { title: "Response" };

export default function ResponsePage() {
  return <ResponseView />;
}
