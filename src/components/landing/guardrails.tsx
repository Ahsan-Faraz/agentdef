"use client";

import { useState } from "react";
import { In, Words } from "@/components/shared/in";
import { ButtonLink } from "@/components/ui/button";
import { palette } from "@/lib/palette";
import { cn } from "@/lib/utils";

type Mode = "dry" | "approve" | "auto";
const MODES: { id: Mode; label: string; line: string; detail: string }[] = [
  { id: "dry", label: "Dry run", line: "Watches and records. Touches nothing.", detail: "Every decision is written down as “would block”. Run it for a week and read what it would have done before you let it do anything." },
  { id: "approve", label: "Approve", line: "Proposes. You decide.", detail: "The agent investigates and prepares the block. It waits, with its evidence, until a person approves or rejects it." },
  { id: "auto", label: "Auto", line: "Acts alone, inside the rules.", detail: "Outside attackers that pass every check are blocked in seconds. Anything touching a protected asset still waits for you." },
];

const N = { alert: 20, agent: 165, policy: 310, human: 455, router: 600 } as const;
const Y = 70, NW = 112, NH = 54, MID = Y + NH / 2;
const paths: Record<Mode, string> = {
  dry: `M${N.alert + NW} ${MID} L${N.policy + NW} ${MID} C${N.policy + NW + 30} ${MID} ${N.human - 30} ${190 + NH / 2} ${N.human} ${190 + NH / 2}`,
  approve: `M${N.alert + NW} ${MID} L${N.router} ${MID}`,
  auto: `M${N.alert + NW} ${MID} L${N.policy + NW} ${MID} C${N.policy + NW + 40} ${MID} ${N.policy + NW + 30} 22 ${N.human + NW / 2} 22 C${N.router - 50} 22 ${N.router - 40} ${MID} ${N.router} ${MID}`,
};

export function Guardrails() {
  const [mode, setMode] = useState<Mode>("approve");
  const m = MODES.find((x) => x.id === mode)!;
  const on = (node: keyof typeof N | "record") =>
    node === "alert" || node === "agent" || node === "policy" || (node === "human" && mode === "approve") || (node === "router" && mode !== "dry") || (node === "record" && mode === "dry");

  const nodes: { id: keyof typeof N | "record"; label: string; sub: string; x: number; y: number; tone?: string }[] = [
    { id: "alert", label: "Alert", sub: "IDS-001 · high", x: N.alert, y: Y, tone: palette.threat },
    { id: "agent", label: "Agent", sub: "investigates", x: N.agent, y: Y },
    { id: "policy", label: "Policy", sub: "3 fixed checks", x: N.policy, y: Y },
    { id: "human", label: "You", sub: "approve or reject", x: N.human, y: Y, tone: palette.wait },
    { id: "router", label: "Router", sub: "drops the source", x: N.router, y: Y, tone: palette.ok },
    { id: "record", label: "Record", sub: "“would block”", x: N.human, y: 190 },
  ];

  return (
    <section id="guardrails" className="mx-auto max-w-[1440px] scroll-mt-16 px-5 pt-24 pb-20 sm:px-8 sm:pt-36 sm:pb-28">
      <div className="grid grid-cols-[minmax(0,1fr)] items-end gap-10 lg:grid-cols-12">
        <In className="lg:col-span-7">
          <p className="eyebrow">Guardrails</p>
          <h2 className="mt-4 text-[clamp(2.6rem,6vw,6rem)] leading-[0.92] font-bold tracking-[-0.05em]">
            You hold
            <br />
            <span className="text-faint">the leash.</span>
          </h2>
        </In>
        <In delay={120} className="lg:col-span-5">
          <div role="radiogroup" aria-label="Response mode" className="grid grid-cols-3 border-y border-line">
            {MODES.map((x, i) => (
              <button
                key={x.id}
                role="radio"
                aria-checked={mode === x.id}
                onClick={() => setMode(x.id)}
                className={cn("relative py-4 text-left transition-colors duration-300", i > 0 && "border-l border-line pl-4", mode === x.id ? "text-fg" : "text-faint hover:text-muted")}
              >
                <span className="font-mono text-[10.5px]">0{i + 1}</span>
                <span className="mt-1 block text-[clamp(1.2rem,2.2vw,1.75rem)] font-bold tracking-[-0.03em]">{x.label}</span>
                <span className={cn("absolute inset-x-0 -bottom-px h-[2px] origin-left bg-fg transition-transform duration-500", mode === x.id ? "scale-x-100" : "scale-x-0")} />
              </button>
            ))}
          </div>
          <div key={mode} className="swap mt-5 min-h-[96px]">
            <p className="text-[19px] font-semibold tracking-[-0.02em]">{m.line}</p>
            <p className="mt-1.5 text-[15.5px] leading-[1.55] text-muted">{m.detail}</p>
          </div>
        </In>
      </div>

      <In delay={200} className="mt-12 sm:mt-16">
        <svg viewBox="0 0 732 262" className="mx-auto h-auto w-full max-w-[1080px]" role="img" aria-label={`Flow in ${m.label} mode: ${m.line}`}>
          <path d={`M${N.alert + NW} ${MID} L${N.router} ${MID}`} stroke={palette.line} strokeWidth="1.5" fill="none" />
          <path d={paths.dry} stroke={palette.line} strokeWidth="1.5" fill="none" strokeDasharray="3 5" />
          <path d={paths.auto} stroke={palette.line} strokeWidth="1.5" fill="none" strokeDasharray="3 5" />
          <path key={`p-${mode}`} d={paths[mode]} stroke={palette.bone} strokeWidth="1.5" fill="none" pathLength={1} className="draw" />
          <circle key={`c-${mode}`} r="4" fill={palette.bone}>
            <animateMotion dur="2.6s" repeatCount="indefinite" path={paths[mode]} />
          </circle>
          {nodes.map((n) => {
            const lit = on(n.id);
            return (
              <g key={n.id} transform={`translate(${n.x} ${n.y})`} className="transition-opacity duration-500" opacity={lit ? 1 : 0.3}>
                <rect width={NW} height={NH} rx="10" fill={palette.surface} stroke={lit ? n.tone ?? palette.bone : palette.lineStrong} strokeWidth="1.25" />
                <text x="12" y="24" fontSize="15" fontWeight="700" fill={lit ? palette.fg : palette.subtle}>
                  {n.label}
                </text>
                <text x="12" y="41" fontSize="9.5" fill={palette.subtle} style={{ fontFamily: "var(--font-mono)" }}>
                  {n.sub}
                </text>
              </g>
            );
          })}
          {mode === "auto" && (
            <text x={N.human + NW / 2} y="14" textAnchor="middle" fontSize="10" fill={palette.subtle} style={{ fontFamily: "var(--font-mono)" }} className="swap">
              skipped when every check passes
            </text>
          )}
        </svg>
      </In>

      {/* the close: start where it can do no harm */}
      <div id="demo" className="mt-24 scroll-mt-24 border-t border-line pt-16 sm:mt-32 sm:pt-24">
        <h2 className="text-[clamp(2.8rem,8.4vw,8.5rem)] leading-[0.9] font-bold tracking-[-0.055em]">
          <Words text="Start in dry run." />
          <br />
          <span className="text-faint">
            <Words text="Decide in a week." start={4} />
          </span>
        </h2>
        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] items-end gap-8 md:grid-cols-2">
          <In>
            <p className="max-w-[480px] text-[17px] leading-[1.55] text-muted sm:text-[18px]">
              It watches every surface and changes nothing. After a week, read what it would have done, then choose how far it goes.
            </p>
          </In>
          <In delay={120} className="flex flex-wrap gap-3 md:justify-end">
            <ButtonLink href="mailto:hello@example.com">Book a demo</ButtonLink>
            <ButtonLink href="/dashboard" variant="secondary">
              Open the live console
            </ButtonLink>
          </In>
        </div>
      </div>
    </section>
  );
}
