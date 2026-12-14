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
        className="inline-flex h-9 items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-3.5 text-xs font-medium text-brand-light hover:bg-brand/15"
        title={modeInfo[s.mode].blurb}
      >
        <span className="text-brand-light/70">Mode</span> {modeInfo[s.mode].label}
      </Link>
      <span
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-xs",
          hb.stalled ? "border-critical/50 bg-critical/10 text-critical" : "border-white/[0.12] bg-black/25 text-muted",
        )}
        aria-live="polite"
      >
        <span className="relative flex size-2">
          {!hb.stalled && hb.live && <span className="absolute inset-0 animate-ping rounded-full bg-ok opacity-60" />}
          <span className={cn("relative size-2 rounded-full", hb.stalled ? "bg-critical" : "bg-ok")} />
        </span>
        {hb.stalled ? `Agent stalled · no cycle for ${Math.round(hb.age)}s` : hb.live ? `Watching · cycle ${ago(hb.last, hb.now)}` : "Watching"}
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
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-md border border-white/[0.1] bg-black/25 px-2 py-0.5 font-mono text-[11px] text-muted hover:border-white/20 hover:text-fg",
        className,
      )}
    >
      <span className="truncate">{shortId(id)}</span>
      {copied ? <Check className="size-3 shrink-0 text-ok" /> : <Copy className="size-3 shrink-0 opacity-60" />}
    </button>
  );
}
