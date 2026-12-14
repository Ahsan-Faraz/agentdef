"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { useSeen } from "@/hooks/use-seen";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

const script: { cmd: string; out: string[] }[] = [
  { cmd: "aegis connect --mirror mirror0", out: ["sensor online · 53,215 rules loaded"] },
  { cmd: "aegis map import ./network.yaml", out: ["14 assets · 9 declared links · 3 on never-block"] },
  { cmd: "aegis mode dry-run", out: ["recording only. nothing will be blocked."] },
];

/** How far each command has been typed, given a character budget. */
function typed(chars: number) {
  const out: { s: (typeof script)[number]; take: number; ran: boolean }[] = [];
  let b = chars;
  let prevRan = true;
  for (const s of script) {
    const take = Math.max(0, Math.min(s.cmd.length, b));
    b -= take;
    const ran = b > 0;
    if (ran) b -= 1;
    if (!(take === 0 && !prevRan)) out.push({ s, take, ran });
    prevRan = ran;
  }
  return out;
}

/** Closing section: three commands, typed out once when the terminal scrolls into view. */
export function Deploy() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const reduced = useReducedMotion();
  const [chars, setChars] = useState(0);
  const total = script.reduce((n, s) => n + s.cmd.length + 1, 0);

  useEffect(() => {
    if (!seen || reduced) return;
    let c = 0;
    let t: ReturnType<typeof setTimeout>;
    const step = () => {
      c++;
      setChars(c);
      if (c >= total) return;
      // pause at the end of each command, as if it ran
      let acc = 0;
      const atEnd = script.some((s) => ((acc += s.cmd.length + 1), acc === c));
      t = setTimeout(step, atEnd ? 650 : 28 + Math.random() * 40);
    };
    t = setTimeout(step, 400);
    return () => clearTimeout(t);
  }, [seen, reduced, total]);

  const shown = reduced && seen ? total : chars;

  return (
    <section id="deploy" className="relative overflow-hidden">
      <div className="mx-auto grid grid-cols-[minmax(0,1fr)] max-w-[1320px] gap-14 px-6 py-24 md:py-32 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6">
          <p className="font-mono text-xs text-subtle">get started</p>
          <h2 className="mt-6 text-[clamp(2.6rem,5.6vw,5rem)] leading-[0.96] font-medium tracking-[-0.05em] text-balance">
            Watch it for a week before it touches anything.
          </h2>
          <p className="mt-8 max-w-lg text-lg leading-relaxed text-muted">
            Point the sensor at a mirror port, describe what is allowed to talk, and run in Dry run. Read what it would
            have done. Move to Approve, then Auto, when the record earns it.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <ButtonLink href="/dashboard" className="h-12 rounded-md px-6 text-[15px]">
              Book a demo <ArrowUpRight className="size-4" />
            </ButtonLink>
            <a href="/dashboard" className="text-[15px] text-muted underline decoration-border-strong underline-offset-4 transition-colors hover:text-fg">
              Open the live console
            </a>
          </div>
        </div>

        <div ref={ref} className="lg:col-span-6 lg:pl-8">
          <div className="border border-border bg-surface/50">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5 font-mono text-[11px] tracking-wide text-subtle uppercase">
              <span>ops@edge-01</span>
              <span>~/aegis</span>
            </div>
            <div className="min-h-[300px] p-5 font-mono text-[13px] leading-7">
              {typed(shown).map(({ s, take, ran }) => {
                return (
                  <div key={s.cmd} className="mb-3">
                    <p className="text-fg">
                      <span className="text-brand-light">$</span> {s.cmd.slice(0, take)}
                      {!ran && <span className="caret ml-0.5 inline-block h-[1.05em] w-[7px] translate-y-[3px] bg-fg/80" />}
                    </p>
                    {ran &&
                      s.out.map((o) => (
                        <p key={o} className="text-subtle">
                          <span className="text-ok">✓</span> {o}
                        </p>
                      ))}
                  </div>
                );
              })}
              {shown >= total && (
                <p className="text-fg">
                  <span className="text-brand-light">$</span>
                  <span className="caret ml-2 inline-block h-[1.05em] w-[7px] translate-y-[3px] bg-fg/80" />
                </p>
              )}
            </div>
          </div>
          <dl className="mt-px grid grid-cols-3 gap-px bg-border">
            {[
              ["sensor", "Suricata on a mirror port"],
              ["agent", "runs inside your network"],
              ["router", "blocks expire on their own"],
            ].map(([k, v]) => (
              <div key={k} className="bg-bg px-4 py-4">
                <dt className="font-mono text-[11px] text-subtle">{k}</dt>
                <dd className="mt-1 text-sm text-fg">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
