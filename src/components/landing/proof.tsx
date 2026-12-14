"use client";

import { useEffect, useRef, useState } from "react";
import { campaign, campaignTotals, type Outcome, type Scenario } from "@/data/alpha";
import { useSeen } from "@/hooks/use-seen";
import { cn } from "@/lib/utils";

type Run = "before" | "after";

const tracks: Scenario["track"][] = ["Recon", "Web", "Credential", "Lateral", "Exfiltration"];
const label: Record<Outcome, string> = { stopped: "stopped", detected: "seen only", missed: "missed" };
const bar: Record<Outcome, string> = { stopped: "bg-ok", detected: "bg-medium", missed: "bg-critical" };
const text: Record<Outcome, string> = { stopped: "text-ok", detected: "text-medium", missed: "text-critical" };

const totals = { before: campaignTotals("before"), after: campaignTotals("after") };
const order: Outcome[] = ["stopped", "detected", "missed"];

/** The full lab campaign as a board. Flips from the 9 Dec run to the 10 Dec run the first time it is seen. */
export function Proof() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const [run, setRun] = useState<Run>("before");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!seen || touched) return;
    const t = setTimeout(() => setRun("after"), 1100);
    return () => clearTimeout(t);
  }, [seen, touched]);

  const pick = (r: Run) => {
    setTouched(true);
    setRun(r);
  };

  const t = totals[run];

  return (
    <section id="proof" className="border-b border-border">
      <div className="mx-auto max-w-[1320px] px-6 py-20 md:py-28">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-12 lg:gap-8">
          <p className="font-mono text-xs text-subtle lg:col-span-3">lab campaign · 25 scenarios</p>
          <div className="lg:col-span-9">
            <h2 className="max-w-3xl text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.98] font-medium tracking-[-0.045em] text-balance">
              Twenty-five attacks. The misses stay in.
            </h2>
            <p className="mt-6 max-w-xl text-lg text-muted">
              Every change is tested by replaying the same campaign against the lab. This is the last run, next to the one
              before it. Ten still get through, and we say which.
            </p>
          </div>
        </div>

        <div ref={ref} className="mt-14 md:mt-20">
          <div className="flex flex-wrap items-end justify-between gap-8 border-b border-border pb-8">
            <dl className="flex flex-wrap gap-x-12 gap-y-6">
              {order.map((o) => {
                const d = totals.after[o] - totals.before[o];
                return (
                  <div key={o}>
                    <dt className="font-mono text-xs text-subtle">{label[o]}</dt>
                    <dd className="mt-1 flex items-baseline gap-3">
                      <span className={cn("text-6xl font-medium tracking-[-0.05em] tabular-nums transition-colors", text[o])}>{t[o]}</span>
                      <span
                        className={cn(
                          "font-mono text-xs transition-opacity duration-500",
                          run === "after" ? "opacity-100" : "opacity-0",
                          (o === "missed" ? d < 0 : d > 0) ? "text-ok" : "text-subtle",
                        )}
                      >
                        {d > 0 ? `+${d}` : d}
                      </span>
                    </dd>
                  </div>
                );
              })}
            </dl>
            <div role="radiogroup" aria-label="Campaign run" className="grid grid-cols-2 border border-border font-mono text-xs">
              {(["before", "after"] as const).map((r) => (
                <button
                  key={r}
                  role="radio"
                  aria-checked={run === r}
                  onClick={() => pick(r)}
                  className={cn("px-4 py-2.5 transition-colors", run === r ? "bg-fg text-bg" : "text-muted hover:text-fg")}
                >
                  {r === "before" ? "9 Dec run" : "10 Dec run"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-5">
            {tracks.map((track) => {
              const items = campaign.filter((s) => s.track === track);
              return (
                <div key={track} className="bg-bg pt-6 sm:pr-4 lg:pr-0">
                  <p className="flex items-baseline justify-between px-1 font-mono text-[11px] tracking-wide text-subtle uppercase lg:px-4">
                    {track}
                    <span className="tabular-nums">
                      {items.filter((s) => s[run] === "stopped").length}/{items.length}
                    </span>
                  </p>
                  <ul className="mt-4 lg:px-4">
                    {items.map((s) => {
                      const o = s[run];
                      const i = campaign.indexOf(s);
                      return (
                        <li key={s.id} className="border-t border-border py-3 first:border-t-0">
                          <div key={o} className="flip-in flex items-start gap-3" style={{ animationDelay: `${i * 35}ms` }}>
                            <span className={cn("mt-1 h-8 w-[3px] shrink-0", bar[o])} />
                            <span className="min-w-0">
                              <span className="block text-[14px] leading-snug text-fg">{s.intent}</span>
                              <span className="mt-1 block font-mono text-[11px] text-subtle">
                                {s.id} · <span className={text[o]}>{label[o]}</span>
                                {run === "after" && s.blocked_s ? ` · ${s.blocked_s}s` : ""}
                                {run === "after" && s.collateral ? " · collateral" : ""}
                              </span>
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>

          <p className="mt-8 max-w-2xl border-l-2 border-high/70 pl-4 text-[15px] leading-relaxed text-muted">
            <span className="text-fg">D1 counts against us.</span> The block stopped the attacker and also cut a real service off
            for 40 seconds. Exfiltration is still our weakest track: none of the four scenarios are stopped yet.
          </p>
        </div>
      </div>
    </section>
  );
}
