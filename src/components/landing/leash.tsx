"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type Tok = [string, "k" | "v" | "c" | "p"];
interface Row {
  toks: Tok[];
  note?: number;
}

const rows: Row[] = [
  { toks: [["# aegis.yaml · what the agent may do", "c"]] },
  { toks: [["mode", "k"], [": ", "p"], ["auto", "v"]], note: 0 },
  { toks: [["block", "k"], [":", "p"]] },
  { toks: [["  router", "k"], [": ", "p"], ["edge-rtr-01", "v"]] },
  { toks: [["  ttl", "k"], [": ", "p"], ["30m", "v"]], note: 1 },
  { toks: [["  max_per_10m", "k"], [": ", "p"], ["3", "v"]], note: 2 },
  { toks: [["  never", "k"], [": [", "p"], ["records-db, audit-log", "v"], ["]", "p"]], note: 3 },
  { toks: [["approve_when", "k"], [":", "p"]] },
  { toks: [["  - ", "p"], ["asset.critical", "v"]], note: 4 },
  { toks: [["  - ", "p"], ["confidence < high", "v"]], note: 4 },
  { toks: [["evidence", "k"], [":", "p"]] },
  { toks: [["  instructions_in_data", "k"], [": ", "p"], ["flag", "v"]], note: 5 },
];

const notes = [
  ["Three modes", "Dry run records, Approve waits for a person, Auto acts. Start in Dry run, move up when you trust it."],
  ["Blocks expire", "Nothing the agent does is permanent. A person has to extend a block."],
  ["Rate limit", "A runaway agent can't cut off the internet. Past three blocks it stops and asks."],
  ["Never-block list", "Some assets are off limits, whatever the agent concludes. Hard rule, checked before every action."],
  ["Escalation", "Critical assets and low-confidence verdicts always go to a person, even in Auto."],
  ["Injection-proof", "Instructions found inside logs, headers or files are reported, never followed."],
] as const;

const never = [
  "Delete or change your data",
  "Make a firewall change permanent",
  "Touch an asset on the never-block list",
  "Follow instructions it finds in evidence",
  "Act without leaving an audit record",
];

const tokColor = { k: "text-brand-light", v: "text-silver", c: "text-subtle", p: "text-subtle" } as const;

/** The safety model as a config file with margin notes. Hover a line to read its note. */
export function Leash() {
  const [active, setActive] = useState(3);

  return (
    <section id="safety" className="border-b border-border">
      <div className="mx-auto max-w-[1320px] px-6 py-20 md:py-28">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-12 lg:gap-8">
          <p className="font-mono text-xs text-subtle lg:col-span-3">guardrails</p>
          <div className="lg:col-span-9">
            <h2 className="max-w-3xl text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.98] font-medium tracking-[-0.045em] text-balance">
              An agent that acts. Inside lines you draw.
            </h2>
            <p className="mt-6 max-w-xl text-lg text-muted">
              Autonomy is a setting, not a leap of faith. Every limit lives in one file you can read and review.
            </p>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-20 lg:grid-cols-12 lg:gap-8">
          {/* config with margin notes */}
          <div className="lg:col-span-8">
            <div className="grid border border-border md:grid-cols-[minmax(0,1fr)_260px] lg:grid-cols-1 xl:grid-cols-[minmax(0,1fr)_260px]">
              <pre className="overflow-x-auto py-4 font-mono text-[13px] leading-8">
                {rows.map((r, i) => {
                  const on = r.note !== undefined && r.note === active;
                  return (
                    <div
                      key={i}
                      onMouseEnter={() => r.note !== undefined && setActive(r.note)}
                      onFocus={() => r.note !== undefined && setActive(r.note)}
                      tabIndex={r.note !== undefined ? 0 : -1}
                      className={cn(
                        "relative flex pr-4 outline-none transition-colors",
                        r.note !== undefined && "cursor-default",
                        on ? "bg-brand/[0.09]" : r.note !== undefined && "hover:bg-white/[0.02]",
                      )}
                    >
                      <span className={cn("absolute inset-y-0 left-0 w-[2px]", on ? "bg-brand" : "bg-transparent")} />
                      <span className="w-12 shrink-0 pr-4 text-right text-subtle/60 select-none tabular-nums">{i + 1}</span>
                      <span>
                        {r.toks.map(([t, c], j) => (
                          <span key={j} className={tokColor[c]}>
                            {t}
                          </span>
                        ))}
                      </span>
                    </div>
                  );
                })}
              </pre>
              <div className="border-t border-border p-6 md:border-t-0 md:border-l lg:border-t lg:border-l-0 xl:border-t-0 xl:border-l">
                <p className="font-mono text-[11px] tracking-wide text-subtle uppercase">Note {active + 1} / 6</p>
                <div key={active} className="fade-swap">
                  <p className="mt-4 text-xl font-medium tracking-tight">{notes[active][0]}</p>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{notes[active][1]}</p>
                </div>
                <div className="mt-8 flex gap-1.5">
                  {notes.map((_, i) => (
                    <button
                      key={i}
                      aria-label={`Note ${i + 1}`}
                      onClick={() => setActive(i)}
                      className={cn("h-1 flex-1 transition-colors", i === active ? "bg-brand" : "bg-border hover:bg-border-strong")}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* the hard no list */}
          <div className="lg:col-span-4">
            <p className="font-serif text-3xl leading-tight italic">What it will never do</p>
            <ul className="mt-6 border-t border-border">
              {never.map((n, i) => (
                <li key={n} className="flex items-baseline gap-4 border-b border-border py-4 text-[15px] text-fg">
                  <span className="shrink-0 font-mono text-xs whitespace-nowrap text-critical tabular-nums">✕ 0{i + 1}</span>
                  {n}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
