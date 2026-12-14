"use client";

import { useRef } from "react";
import { useScene } from "@/components/landing/scene";
import { campaign, outcomeInfo, type Outcome, type Scenario } from "@/data/alpha";

/**
 * Pinned scene. Twenty-five attacks as twenty-five bars. Scrolling replays the night:
 * 9 Dec (4 local rules) → 10 Dec (53,215 rules). Bars flip one by one; the counters follow.
 * Everything here is written straight to the DOM from scroll; React never re-renders.
 */

const tracks: Scenario["track"][] = ["Recon", "Web", "Credential", "Lateral", "Exfiltration"];
const ordered = tracks.flatMap((t) => campaign.filter((c) => c.track === t));
const changes = ordered.filter((c) => c.before !== c.after);
// when, in scroll progress, each changing bar flips
const flipAt = new Map(changes.map((c, i) => [c.id, 0.3 + (i / Math.max(1, changes.length - 1)) * 0.4]));
const order: Outcome[] = ["stopped", "detected", "missed"];

export function RedTeam() {
  const ref = useRef<HTMLElement>(null);
  const nums = useRef<Record<Outcome, HTMLSpanElement | null>>({ stopped: null, detected: null, missed: null });
  const date = useRef<HTMLDivElement>(null);
  const last = useRef("");

  useScene(ref, (p) => {
    const counts: Record<Outcome, number> = { stopped: 0, detected: 0, missed: 0 };
    for (const c of ordered) {
      const t = flipAt.get(c.id);
      counts[t !== undefined && p >= t ? c.after : c.before]++;
    }
    const key = `${counts.stopped}-${counts.detected}-${counts.missed}-${p > 0.3 ? 1 : 0}`;
    if (key === last.current) return;
    last.current = key;
    for (const o of order) if (nums.current[o]) nums.current[o]!.textContent = String(counts[o]);
    if (date.current) date.current.dataset.run = p > 0.3 ? "after" : "before";
  });

  return (
    <section id="redteam" ref={ref} className="relative h-[300vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden pt-16">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <div>
              <p className="eyebrow">Red team</p>
              <h2 className="mt-4 text-[clamp(2.4rem,5.6vw,5.4rem)] leading-[0.95] font-bold tracking-[-0.05em]">
                We attack it every night.
                <br />
                <span className="text-faint">Then we publish the misses.</span>
              </h2>
            </div>
            {/* the run, rolling from one night to the next */}
            <div ref={date} data-run="before" className="group relative h-[52px] w-[230px] overflow-hidden text-right">
              <div className="transition-transform duration-700 ease-[var(--ease-out-quint)] group-data-[run=after]:-translate-y-[52px]">
                <p className="flex h-[52px] flex-col justify-center gap-1.5 leading-none">
                  <span className="block text-[26px] leading-none font-bold tracking-[-0.03em]">9 Dec</span>
                  <span className="font-mono text-[11px] text-subtle">4 local rules</span>
                </p>
                <p className="flex h-[52px] flex-col justify-center gap-1.5 leading-none">
                  <span className="block text-[26px] leading-none font-bold tracking-[-0.03em]">10 Dec</span>
                  <span className="font-mono text-[11px] text-subtle">53,215 ET Open rules</span>
                </p>
              </div>
            </div>
          </div>

          {/* 25 bars */}
          <div className="mt-10 flex h-[clamp(120px,24vh,240px)] gap-[clamp(8px,1.6vw,22px)] sm:mt-10" role="img" aria-label="25 attacks. 9 Dec: 9 stopped, 16 missed. 10 Dec: 11 stopped, 4 detected, 10 missed.">
            {tracks.map((t) => (
              <div key={t} className="flex min-w-0 flex-col" style={{ flex: campaign.filter((c) => c.track === t).length }}>
                <div className="flex flex-1 gap-[clamp(2px,0.4vw,6px)]">
                  {campaign
                    .filter((c) => c.track === t)
                    .map((c) => {
                      const at = flipAt.get(c.id);
                      return (
                        <span key={c.id} title={`${c.id} · ${c.intent}`} className="relative flex-1 overflow-hidden rounded-[3px]" style={{ background: outcomeInfo[c.before].color }}>
                          {at !== undefined && (
                            <span
                              className="absolute inset-0 origin-bottom"
                              style={{ background: outcomeInfo[c.after].color, transform: `scaleY(clamp(0, calc((var(--p, 0) - ${at}) * 40), 1))` }}
                            />
                          )}
                        </span>
                      );
                    })}
                </div>
                <p className="mt-3 truncate font-mono text-[10px] text-subtle sm:text-[11px]">{t}</p>
              </div>
            ))}
          </div>

          {/* counters */}
          <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-5 sm:mt-10">
            {order.map((o) => (
              <div key={o}>
                <dt className="flex items-center gap-2 text-[13px] text-muted sm:text-[15px]">
                  <span className="size-2 rounded-[2px]" style={{ background: outcomeInfo[o].color }} />
                  {o === "stopped" ? "Stopped" : o === "detected" ? "Detected" : "Missed"}
                </dt>
                <dd className="mt-2 text-[clamp(2.4rem,5.2vw,4.8rem)] leading-none font-bold tracking-[-0.05em] num">
                  <span ref={(el) => void (nums.current[o] = el)}>{campaign.filter((c) => c.before === o).length}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 max-w-[620px] text-[15px] leading-[1.55] text-subtle sm:text-[16px]">
            Ten attacks still get through, mostly slow and encrypted ones. They stay on the board because they are real.
          </p>
        </div>
      </div>
    </section>
  );
}
