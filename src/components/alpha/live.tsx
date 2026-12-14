"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { modeInfo, shortId } from "@/data/alpha";
import { ago, useAlpha } from "@/hooks/use-alpha";
import { cn } from "@/lib/utils";

/** Seconds after which a silent agent counts as stalled (handoff 6.2). */
export const STALL_AFTER_S = 10;

export function useHeartbeat() {
  const s = useAlpha();
  const age = s.now === null ? 0 : (s.now - Date.parse(s.watch.last_cycle_end)) / 1000;
  return { live: s.now !== null, age, stalled: s.now !== null && age > STALL_AFTER_S, last: s.watch.last_cycle_end, now: s.now };
}

/** Mode + heartbeat. Turns red when the agent stops cycling. */
export function AgentStatus({ className }: { className?: string }) {
  const s = useAlpha();
  const hb = useHeartbeat();
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Link
        href="/dashboard/response"
        className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong px-3.5 text-[12.5px] text-fg transition-colors hover:border-faint"
        title={modeInfo[s.mode].blurb}
      >
        <span className="text-subtle">Mode</span>
        <span className="font-semibold">{modeInfo[s.mode].label}</span>
      </Link>
      <span
        className={cn("inline-flex h-9 items-center gap-2 rounded-full border px-3.5 font-mono text-[12px]", hb.stalled ? "border-threat/50 text-threat" : "border-line-strong text-muted")}
        aria-live="polite"
      >
        <span className={cn("size-1.5 rounded-full", hb.stalled ? "bg-threat" : "beat bg-ok")} />
        {hb.stalled ? `stalled · no cycle for ${Math.round(hb.age)}s` : hb.live ? `watching · cycle ${ago(hb.last, hb.now)}` : "watching"}
      </span>
    </div>
  );
}

/** Shortened 64-char ID; full value on hover, click to copy. */
export function IdChip({ id, className }: { id: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title={id}
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard?.writeText(id).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        });
      }}
      className={cn("inline-flex max-w-full items-center gap-1.5 rounded-[5px] border border-line-strong px-1.5 py-0.5 font-mono text-[11.5px] text-subtle transition-colors hover:border-faint hover:text-fg", className)}
    >
      <span className="truncate">{shortId(id)}</span>
      {copied ? <Check className="size-3 shrink-0 text-ok" /> : <Copy className="size-3 shrink-0 opacity-50" />}
    </button>
  );
}
