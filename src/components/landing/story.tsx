"use client";

import { useRef, useState } from "react";
import { KeyRound, LogOut, Timer } from "lucide-react";
import { useScene } from "@/components/landing/scene";
import { palette } from "@/lib/palette";
import { cn } from "@/lib/utils";

/**
 * One pinned scene: a single case travels from signal to action while you scroll.
 * Left: a rolling chapter title. Right: the case file, one visual per chapter.
 */

const STAGES = [
  { title: "Detect.", line: "A signal crosses a rule on any surface. A case opens in under a second." },
  { title: "Investigate.", line: "It questions the evidence with read-only tools, like a senior analyst." },
  { title: "Conclude.", line: "A verdict with a confidence level, and a citation for every claim." },
  { title: "Act.", line: "It acts inside your policy, records why, and the action expires on its own." },
];

const STATUS = [
  { label: "Open", color: palette.threat },
  { label: "Investigating", color: palette.bone },
  { label: "Suspicious", color: palette.bone },
  { label: "Contained", color: palette.ok },
];

const EVIDENCE = [
  { id: "E1", label: "sign-ins" },
  { id: "E2", label: "IP reputation" },
  { id: "E3", label: "MFA log" },
];

const mono = { fontFamily: "var(--font-mono)" } as const;
const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export function Story() {
  const ref = useRef<HTMLElement>(null);
  const [stage, setStage] = useState(0);
  useScene(ref, (p) => setStage(Math.min(3, Math.floor(p * 4))));

  return (
    <section id="method" ref={ref} className="relative h-[440vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden pt-16">
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-[minmax(0,1fr)] gap-6 px-5 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="lg:col-span-5">
            <p className="eyebrow flex items-center gap-3">
              How it works
              <span className="text-fg">
                <Roller index={stage} items={["01", "02", "03", "04"]} />
              </span>
              <span className="text-faint">/ 04</span>
            </p>
            <h2 className="mt-4 text-[clamp(2.6rem,5.4vw,5.6rem)] leading-none font-bold tracking-[-0.05em] lg:mt-6">
              <Roller index={stage} items={STAGES.map((s) => s.title)} />
            </h2>
            <p key={stage} className="swap mt-4 max-w-[400px] text-[16px] leading-[1.55] text-muted sm:text-[18px] lg:mt-6">
              {STAGES[stage].line}
            </p>
            <div className="mt-6 grid max-w-[400px] grid-cols-4 gap-1.5 lg:mt-10" aria-hidden>
              {STAGES.map((_, i) => (
                <span key={i} className="h-[2px] overflow-hidden bg-line">
                  <span className="block h-full origin-left bg-fg" style={{ transform: `scaleX(clamp(0, calc(var(--p, 0) * 4 - ${i}), 1))` }} />
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <CaseFile stage={stage} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** A word that rolls vertically to the next one, like a split-flap display. */
function Roller({ index, items }: { index: number; items: string[] }) {
  return (
    <span className="relative inline-flex h-[1.08em] overflow-hidden align-bottom">
      <span className="flex flex-col transition-transform duration-[900ms] ease-[var(--ease-out-quint)]" style={{ transform: `translateY(${-index * 1.08}em)` }}>
        {items.map((t, i) => (
          <span key={t} aria-hidden={i !== index} className={cn("block h-[1.08em] leading-[1.08] transition-opacity duration-500", i === index ? "opacity-100" : "opacity-0")}>
            {t}
          </span>
        ))}
      </span>
    </span>
  );
}

function CaseFile({ stage }: { stage: number }) {
  const st = STATUS[stage];
  return (
    <div className="relative overflow-hidden rounded-[22px] border border-line bg-surface">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_45%,rgb(237_237_234/0.05),transparent)]" />
      <div className="relative flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
        <p className="truncate font-mono text-[11.5px] text-subtle">
          Case <span className="text-fg">4127</span> · Identity<span className="hidden sm:inline"> · j.chen@corp</span>
        </p>
        <p className="flex shrink-0 items-center gap-2 font-mono text-[11.5px]" style={{ color: st.color }}>
          <span className={cn("size-2 rounded-full", stage === 1 && "animate-pulse")} style={{ background: st.color }} />
          <span key={stage} className="swap">
            {st.label}
          </span>
        </p>
      </div>

      <div className="relative h-[340px] sm:h-[400px]">
        {[Detect, Investigate, Conclude, Act].map((Panel, i) => (
          <div
            key={i}
            aria-hidden={i !== stage}
            className={cn(
              "absolute inset-0 px-5 py-5 transition-[opacity,transform,filter] duration-700 ease-[var(--ease-out-quint)] sm:px-7 sm:py-6",
              i === stage ? "opacity-100" : "pointer-events-none opacity-0 blur-[3px]",
              i < stage && "-translate-y-6",
              i > stage && "translate-y-6",
            )}
          >
            {/* remount on entry so every draw-in plays again */}
            <Panel key={i === stage ? "on" : "off"} on={i === stage} />
          </div>
        ))}
      </div>

      <div className="relative flex flex-wrap items-center gap-2 border-t border-line px-5 py-4 sm:px-7">
        <span className="mr-2 font-mono text-[10.5px] tracking-[0.1em] text-faint uppercase">Evidence</span>
        {EVIDENCE.map((e, i) => {
          const found = stage >= 1;
          const cited = stage >= 2;
          return (
            <span
              key={e.id}
              className={cn(
                "inline-flex h-7 items-center gap-2 rounded-full border px-3 font-mono text-[11px] transition-all duration-500",
                !found && "border-dashed border-line-strong text-faint",
                found && !cited && "border-faint text-muted",
                cited && "border-fg bg-fg text-bg",
              )}
              style={{ transitionDelay: `${i * 120}ms` }}
            >
              {e.id}
              <span className={cn("transition-opacity", found ? "opacity-100" : "opacity-0")}>{e.label}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Fades a piece in when its chapter becomes active, in order. */
function Seq({ on, i, className, children }: { on: boolean; i: number; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn(on ? "animate-fade-up" : "opacity-0", className)} style={{ animationDelay: `${150 + i * 160}ms` }}>
      {children}
    </div>
  );
}

/* ---------------- 01 Detect: a dot-matrix field, two sign-ins, one impossible arc ---------------- */

function Detect({ on }: { on: boolean }) {
  const ber = { x: 300, y: 64 };
  const los = { x: 250, y: 236 };
  const arc = `M${ber.x} ${ber.y} Q 440 150 ${los.x} ${los.y}`;
  return (
    <div className="flex h-full flex-col">
      <Seq on={on} i={0} className="flex items-center justify-between font-mono text-[11px]">
        <span className="flex items-center gap-2 text-threat">
          <span className="size-1.5 rounded-full bg-threat" /> ID-002 · impossible travel
        </span>
        <span className="text-subtle">02:18:07</span>
      </Seq>
      <div className="relative mt-3 min-h-0 flex-1">
        <svg viewBox="0 0 560 300" className="absolute inset-0 h-full w-full" aria-label="Sign-in from Berlin at 02:14, then Lagos at 02:18, 4,900 km apart">
          <defs>
            <pattern id="st-dots" width="11" height="11" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1.1" fill={palette.bone} />
            </pattern>
            <radialGradient id="st-fade" cx="50%" cy="50%" r="60%">
              <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <mask id="st-mask">
              <rect width="560" height="300" fill="url(#st-fade)" />
            </mask>
            <linearGradient id="st-arc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={palette.bone} />
              <stop offset="1" stopColor={palette.threat} />
            </linearGradient>
          </defs>
          <rect width="560" height="300" fill="url(#st-dots)" mask="url(#st-mask)" />

          <path d={arc} fill="none" stroke={palette.lineStrong} strokeWidth="1.5" />
          <path d={arc} fill="none" stroke="url(#st-arc)" strokeWidth="2" pathLength={1} className="draw" style={delay(500)} />
          <circle r="4" fill={palette.threat}>
            <animateMotion dur="2.2s" begin="0.5s" repeatCount="indefinite" path={arc} keyPoints="0;1;1" keyTimes="0;0.6;1" calcMode="linear" />
          </circle>

          <circle cx={ber.x} cy={ber.y} r="5" fill={palette.bone} />
          <circle cx={ber.x} cy={ber.y} r="12" fill="none" stroke={palette.bone} strokeOpacity="0.35" />
          <g className="pop" style={delay(350)}>
            <rect x={ber.x - 156} y={ber.y - 18} width="132" height="36" rx="8" fill={palette.surface2} stroke={palette.lineStrong} />
            <text x={ber.x - 144} y={ber.y - 3} fontSize="12" fill={palette.fg} style={mono}>
              Berlin
            </text>
            <text x={ber.x - 144} y={ber.y + 11} fontSize="10" fill={palette.subtle} style={mono}>
              02:14 · usual device
            </text>
          </g>

          <circle cx={los.x} cy={los.y} r="5" fill={palette.threat} />
          <circle cx={los.x} cy={los.y} r="5" fill="none" stroke={palette.threat}>
            <animate attributeName="r" values="5;30" dur="1.5s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.9;0" dur="1.5s" repeatCount="indefinite" />
          </circle>
          <g className="pop" style={delay(900)}>
            <rect x={los.x - 166} y={los.y - 18} width="136" height="36" rx="8" fill="#1d1213" stroke="rgb(229 72 77 / 0.5)" />
            <text x={los.x - 154} y={los.y - 3} fontSize="12" fill={palette.threat} style={mono}>
              Lagos
            </text>
            <text x={los.x - 154} y={los.y + 11} fontSize="10" fill={palette.subtle} style={mono}>
              02:18 · new device
            </text>
          </g>

          <g className="pop" style={delay(1200)}>
            <text x="396" y="146" fontSize="46" fontWeight="700" fill={palette.fg} letterSpacing="-1.6">
              4 min
            </text>
            <text x="398" y="168" fontSize="11.5" fill={palette.subtle} style={mono}>
              4,900 km apart
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}

/* ---------------- 02 Investigate: the agent queries three read-only tools ---------------- */

const TOOLS = [
  { call: "signins()", out: "2 countries, 4 min apart", e: "E1", y: 52 },
  { call: "ip_reputation()", out: "Residential proxy, new today", e: "E2", y: 150 },
  { call: "mfa_log()", out: "7 pushes in 90 s, 7th approved", e: "E3", y: 248 },
];

function Investigate({ on }: { on: boolean }) {
  const hub = { x: 74, y: 150 };
  return (
    <div className="flex h-full flex-col">
      <Seq on={on} i={0} className="flex items-center justify-between font-mono text-[11px] text-subtle">
        <span>3 read-only calls · nothing written</span>
        <span className="text-fg">1.8 s</span>
      </Seq>
      <div className="relative mt-3 min-h-0 flex-1">
        <svg viewBox="0 0 560 300" className="absolute inset-0 h-full w-full" aria-label="The agent calls three read-only tools">
          <g transform={`translate(${hub.x} ${hub.y})`}>
            <circle r="48" fill="none" stroke={palette.lineStrong} strokeDasharray="2 6">
              <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="14s" repeatCount="indefinite" />
            </circle>
            <circle r="34" fill={palette.surface2} stroke={palette.bone} strokeOpacity="0.5" />
            <text textAnchor="middle" y="4" fontSize="12" fill={palette.fg} style={mono}>
              agent
            </text>
          </g>

          {TOOLS.map((t, i) => {
            const path = `M${hub.x + 36} ${hub.y} C ${hub.x + 96} ${hub.y} ${hub.x + 84} ${t.y} 196 ${t.y}`;
            return (
              <g key={t.call}>
                <path d={path} fill="none" stroke={palette.lineStrong} strokeWidth="1.25" />
                <path d={path} fill="none" stroke={palette.bone} strokeWidth="1.25" pathLength={1} className="draw" style={delay(300 + i * 450)} />
                <circle r="3" fill={palette.bone}>
                  <animateMotion dur="1.8s" begin={`${0.3 + i * 0.45}s`} repeatCount="indefinite" path={path} />
                </circle>
                <g className="pop" style={delay(650 + i * 450)}>
                  <rect x="200" y={t.y - 36} width="350" height="72" rx="12" fill={palette.surface2} stroke={palette.lineStrong} />
                  <text x="218" y={t.y - 8} fontSize="14" fill={palette.fg} style={mono}>
                    {t.call}
                  </text>
                  <text x="218" y={t.y + 17} fontSize="16" fill={palette.muted}>
                    {t.out}
                  </text>
                  <rect x="502" y={t.y - 23} width="34" height="22" rx="11" fill="none" stroke={palette.faint} />
                  <text x="519" y={t.y - 8} textAnchor="middle" fontSize="11" fill={palette.muted} style={mono}>
                    {t.e}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/* ---------------- 03 Conclude: a confidence gauge and cited claims ---------------- */

function Conclude({ on }: { on: boolean }) {
  const R = 78;
  const C = { x: 110, y: 120 };
  const at = (deg: number, r = R) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return { x: +(C.x + r * Math.cos(a)).toFixed(2), y: +(C.y + r * Math.sin(a)).toFixed(2) };
  };
  const s = at(-120);
  const e = at(120);
  const track = `M ${s.x} ${s.y} A ${R} ${R} 0 1 1 ${e.x} ${e.y}`;
  const ticks = Array.from({ length: 25 }, (_, i) => -120 + i * 10);
  const claims = [
    { t: "Account takeover via MFA fatigue", e: ["E1", "E3"] },
    { t: "A proxy, not a traveller", e: ["E2"] },
  ];
  return (
    <div className="flex h-full flex-col">
      <Seq on={on} i={0} className="font-mono text-[11px] text-subtle">
        Verdict
      </Seq>
      <div className="mt-2 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] items-center gap-4 sm:grid-cols-[210px_minmax(0,1fr)] sm:gap-7">
        <Seq on={on} i={1} className="hidden sm:block">
          <svg viewBox="0 0 220 200" className="h-auto w-full" aria-label="Confidence 92 percent">
            {ticks.map((d) => {
              const a = at(d, R + 15);
              const b = at(d, R + (d % 60 === 0 ? 24 : 19));
              return <line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={d <= 100 ? palette.faint : palette.line} strokeWidth="1.25" />;
            })}
            <path d={track} fill="none" stroke={palette.line} strokeWidth="10" strokeLinecap="round" />
            <path d={track} fill="none" stroke={palette.bone} strokeWidth="10" strokeLinecap="round" pathLength={100} className="g-gauge" />
            <text x={C.x} y={C.y + 10} textAnchor="middle" fontSize="46" fontWeight="700" fill={palette.fg} letterSpacing="-1.5">
              92
            </text>
            <text x={C.x} y={C.y + 32} textAnchor="middle" fontSize="11" fill={palette.subtle} style={mono}>
              % confidence
            </text>
          </svg>
        </Seq>
        <div className="min-w-0">
          <Seq on={on} i={2}>
            <p className="text-[clamp(2.4rem,4.4vw,3.6rem)] leading-none font-bold tracking-[-0.05em]">Suspicious</p>
            <p className="mt-2 font-mono text-[11.5px] text-muted sm:hidden">92 % confidence</p>
          </Seq>
          <div className="mt-5 space-y-2.5">
            {claims.map((c, i) => (
              <Seq key={c.t} on={on} i={i + 3} className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-surface-2 px-4 py-3">
                <span className="text-[15px] leading-snug sm:text-[16px]">{c.t}</span>
                <span className="flex shrink-0 gap-1">
                  {c.e.map((id) => (
                    <span key={id} className="rounded-full bg-fg px-2 py-0.5 font-mono text-[10.5px] text-bg">
                      {id}
                    </span>
                  ))}
                </span>
              </Seq>
            ))}
            <Seq on={on} i={5} className="flex items-center justify-between gap-3 rounded-[12px] border border-dashed border-line-strong px-4 py-3">
              <span className="text-[15px] leading-snug text-subtle italic sm:text-[16px]">Unknown: files opened after 02:18</span>
              <span className="shrink-0 font-mono text-[10.5px] text-faint">stated</span>
            </Seq>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 04 Act: a response timeline and three actions ---------------- */

const MARKS = [
  { t: 0, label: "Signal", c: palette.threat },
  { t: 1.8, label: "Investigated", c: palette.bone },
  { t: 4.1, label: "Verdict", c: palette.bone },
  { t: 6.9, label: "Contained", c: palette.ok },
];

function Act({ on }: { on: boolean }) {
  const actions = [
    { icon: LogOut, n: "3", label: "sessions revoked" },
    { icon: KeyRound, n: "MFA", label: "re-enrolment forced" },
    { icon: Timer, n: "30:00", label: "new-country sign-ins held", ring: true },
  ];
  return (
    <div className="flex h-full flex-col">
      <Seq on={on} i={0} className="flex items-center justify-between font-mono text-[11px]">
        <span className="flex items-center gap-2 text-ok">
          <span className="size-1.5 rounded-full bg-ok" /> Contained in 6.9 s
        </span>
        <span className="text-subtle">audit a7f3·91c2</span>
      </Seq>

      <div className="relative mt-8 h-16 px-1">
        <span className="absolute inset-x-1 top-[7px] h-px bg-line" />
        <span className="grow-x absolute inset-x-1 top-[6px] h-[3px] rounded-full bg-[linear-gradient(90deg,var(--color-threat),var(--color-bone)_45%,var(--color-ok))]" style={delay(200)} />
        {MARKS.map((m, i) => {
          const first = i === 0;
          const last = i === MARKS.length - 1;
          return (
            <span key={m.label} className="pop absolute top-0" style={{ left: `calc(4px + ${(m.t / 6.9) * 100}% - ${(m.t / 6.9) * 8}px)`, ...delay(250 + i * 260) }}>
              <span className="absolute top-0 -left-[7.5px] size-[15px] rounded-full border-[3px] border-surface" style={{ background: m.c }} />
              <span className={cn("absolute top-6 whitespace-nowrap", first ? "-left-1" : last ? "-right-1 text-right" : "hidden -translate-x-1/2 sm:block")}>
                <span className="block text-[13px] text-fg sm:text-[14px]">{m.label}</span>
                <span className="font-mono text-[11px] text-subtle num">{m.t.toFixed(1)} s</span>
              </span>
            </span>
          );
        })}
      </div>

      <div className="mt-auto grid grid-cols-3 gap-2.5 sm:gap-3">
        {actions.map((a, i) => (
          <Seq key={a.label} on={on} i={i + 4} className="relative overflow-hidden rounded-[14px] border border-line bg-surface-2 p-3.5 sm:p-4">
            <span className="flex h-6 items-center justify-between">
              <a.icon className="size-4 text-ok" strokeWidth={1.8} />
              {a.ring && (
                <svg viewBox="0 0 24 24" className="size-6 -rotate-90" aria-hidden>
                  <circle cx="12" cy="12" r="9" fill="none" stroke={palette.line} strokeWidth="2.5" />
                  <circle cx="12" cy="12" r="9" fill="none" stroke={palette.ok} strokeWidth="2.5" pathLength={1} strokeLinecap="round" className="draw" style={delay(1400)} />
                </svg>
              )}
            </span>
            <span className="mt-4 block text-[clamp(1.3rem,2.4vw,2rem)] leading-none font-bold tracking-[-0.04em] num">{a.n}</span>
            <span className="mt-1.5 block text-[12px] leading-snug text-muted sm:text-[13px]">{a.label}</span>
          </Seq>
        ))}
      </div>
    </div>
  );
}
