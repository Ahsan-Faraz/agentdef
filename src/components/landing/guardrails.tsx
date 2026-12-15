"use client";

import { useRef, useState } from "react";
import { useScene } from "@/components/landing/scene";
import { In, Words } from "@/components/shared/in";
import { ButtonLink } from "@/components/ui/button";
import { palette } from "@/lib/palette";
import { cn } from "@/lib/utils";

type Mode = "dry" | "approve" | "auto";
const MODES: { id: Mode; label: string; line: string; detail: string }[] = [
  {
    id: "dry",
    label: "Dry run",
    line: "Watches and records. Touches nothing.",
    detail:
      "Every decision is written down as “would block”. Run it for a week and read what it would have done before you let it do anything.",
  },
  {
    id: "approve",
    label: "Approve",
    line: "Proposes. You decide.",
    detail:
      "The agent investigates and prepares the block. It waits, with its evidence, until a person approves or rejects it.",
  },
  {
    id: "auto",
    label: "Auto",
    line: "Acts alone, inside the rules.",
    detail:
      "Outside attackers that pass every check are blocked in seconds. Anything touching a protected asset still waits for you.",
  },
];

type NodeId = "alert" | "agent" | "policy" | "human" | "router" | "record";
// diagram space: 1000 × 300. Boxes are HTML on top of the SVG lines, so their text wraps instead of spilling.
const BW = 150;
const BH = 78;
const Y = 110;
const MID = Y + BH / 2;
const BOX: Record<
  NodeId,
  { x: number; y: number; label: string; sub: string; tone?: string }
> = {
  alert: {
    x: 20,
    y: Y,
    label: "Alert",
    sub: "IDS-001 · high",
    tone: palette.threat,
  },
  agent: { x: 225, y: Y, label: "Agent", sub: "Investigates" },
  policy: { x: 430, y: Y, label: "Policy", sub: "3 fixed checks" },
  human: {
    x: 635,
    y: Y,
    label: "You",
    sub: "Approve or reject",
    tone: palette.wait,
  },
  router: {
    x: 830,
    y: Y,
    label: "Router",
    sub: "Drops the source",
    tone: palette.ok,
  },
  record: { x: 635, y: 212, label: "Record", sub: "“Would block”" },
};
const RMID = 212 + BH / 2;
const PATH: Record<Mode, string> = {
  dry: `M170 ${MID} L580 ${MID} C615 ${MID} 600 ${RMID} 635 ${RMID}`,
  approve: `M170 ${MID} L830 ${MID}`,
  auto: `M170 ${MID} L580 ${MID} C625 ${MID} 610 34 712 34 C805 34 795 ${MID} 830 ${MID}`,
};
// how far along each mode's path a box sits, 0 → 1, so it lights as the line reaches it
const AT: Record<Mode, Partial<Record<NodeId, number>>> = {
  dry: { alert: 0, agent: 0.1, policy: 0.48, record: 1 },
  approve: { alert: 0, agent: 0.08, policy: 0.39, human: 0.7, router: 1 },
  auto: { alert: 0, agent: 0.08, policy: 0.36, router: 1 },
};

export function Guardrails() {
  const scene = useRef<HTMLElement>(null);
  const [i, setI] = useState(1);
  const shown = useRef(1);
  const mode = MODES[i].id;
  const m = MODES[i];

  // three modes, one per third of the scroll; within each third the path draws itself
  useScene(scene, (p) => {
    const idx = Math.min(2, Math.floor(p * 3));
    const local = p * 3 - idx;
    scene.current?.style.setProperty(
      "--d",
      Math.min(1, local * 1.7).toFixed(3),
    );
    if (idx !== shown.current) {
      shown.current = idx;
      setI(idx);
    }
  });

  const jump = (idx: number) => {
    const el = scene.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: top + span * ((idx + 0.62) / 3),
      behavior: "smooth",
    });
  };

  const lit = (id: NodeId) => AT[mode][id] !== undefined;
  const glow = (id: NodeId) => {
    const at = AT[mode][id];
    return at === undefined
      ? "0.28"
      : `clamp(0.28, calc(0.28 + (var(--d, 1) - ${at}) * 9), 1)`;
  };
  const steps: NodeId[] =
    mode === "dry"
      ? ["alert", "agent", "policy", "record"]
      : mode === "approve"
        ? ["alert", "agent", "policy", "human", "router"]
        : ["alert", "agent", "policy", "router"];

  return (
    <>
      <section
        ref={scene}
        id="guardrails"
        className="relative h-[300vh] scroll-mt-0"
        style={{ ["--d" as string]: 1 }}
      >
        <div className="sticky top-0 mx-auto flex h-[100svh] max-w-[1440px] flex-col justify-center px-5 pt-20 pb-8 sm:px-8">
          <div className="grid grid-cols-[minmax(0,1fr)] items-end gap-6 lg:grid-cols-12 lg:gap-10">
            <In className="lg:col-span-7">
              <p className="eyebrow">Guardrails</p>
              <h2 className="mt-4 text-[clamp(2.4rem,6vw,6rem)] leading-[0.92] font-bold tracking-[-0.05em]">
                You hold
                <br />
                <span className="text-faint">the leash.</span>
              </h2>
            </In>
            <In delay={120} className="lg:col-span-5">
              <div
                role="radiogroup"
                aria-label="Response mode"
                className="grid grid-cols-3 border-y border-line"
              >
                {MODES.map((x, k) => (
                  <button
                    key={x.id}
                    role="radio"
                    aria-checked={i === k}
                    onClick={() => jump(k)}
                    className={cn(
                      "relative py-3.5 text-left transition-colors duration-300 sm:py-4",
                      k > 0 && "border-l border-line pl-4",
                      i === k ? "text-fg" : "text-faint hover:text-muted",
                    )}
                  >
                    <span className="font-mono text-[11.5px]">0{k + 1}</span>
                    <span className="mt-1 block text-[clamp(1.1rem,2.2vw,1.75rem)] font-bold tracking-[-0.03em]">
                      {x.label}
                    </span>
                    {/* fills with scroll while this mode is on */}
                    <span
                      className="absolute inset-x-0 -bottom-px h-[2px] origin-left bg-fg"
                      style={{
                        transform:
                          k < i
                            ? "scaleX(1)"
                            : k > i
                              ? "scaleX(0)"
                              : "scaleX(var(--d, 1))",
                      }}
                    />
                  </button>
                ))}
              </div>
              <div key={mode} className="swap mt-4 min-h-[92px] sm:mt-5">
                <p className="text-[18px] font-semibold tracking-[-0.02em] sm:text-[19px]">
                  {m.line}
                </p>
                <p className="mt-1.5 text-[14.5px] leading-[1.55] text-muted sm:text-[15.5px]">
                  {m.detail}
                </p>
              </div>
            </In>
          </div>

          {/* wide screens: the flow */}
          <div
            className="relative mx-auto mt-10 hidden aspect-[1000/300] w-full max-w-[1080px] lg:block xl:mt-14"
            role="img"
            aria-label={`Flow in ${m.label} mode: ${m.line}`}
          >
            <svg
              viewBox="0 0 1000 300"
              className="absolute inset-0 size-full overflow-visible"
              aria-hidden
            >
              <path
                d={PATH.approve}
                stroke={palette.line}
                strokeWidth="1.5"
                fill="none"
              />
              <path
                d={PATH.dry}
                stroke={palette.line}
                strokeWidth="1.5"
                fill="none"
                strokeDasharray="3 6"
              />
              <path
                d={PATH.auto}
                stroke={palette.line}
                strokeWidth="1.5"
                fill="none"
                strokeDasharray="3 6"
              />
              <path
                key={`p-${mode}`}
                d={PATH[mode]}
                stroke={palette.bone}
                strokeWidth="2"
                fill="none"
                pathLength={1}
                strokeDasharray="1 1"
                style={{ strokeDashoffset: "calc(1 - var(--d, 1))" }}
              />
              <circle
                key={`c-${mode}`}
                r="5"
                fill={palette.bone}
                style={{
                  opacity: "clamp(0, calc((var(--d, 1) - 0.95) * 20), 1)",
                }}
              >
                <animateMotion
                  dur="2.4s"
                  repeatCount="indefinite"
                  path={PATH[mode]}
                />
              </circle>
            </svg>

            {mode === "auto" && (
              <p
                className="swap absolute top-0 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line bg-bg px-3 py-1 text-[12px] whitespace-nowrap text-muted"
                style={{ left: "71.2%" }}
              >
                You are skipped when every check passes
              </p>
            )}

            {(Object.keys(BOX) as NodeId[]).map((id) => {
              const b = BOX[id];
              const on = lit(id);
              return (
                <div
                  key={id}
                  className="absolute flex flex-col justify-center rounded-[12px] border bg-surface px-[1.1%] transition-[border-color,box-shadow] duration-500"
                  style={{
                    left: `${b.x / 10}%`,
                    top: `${b.y / 3}%`,
                    width: `${BW / 10}%`,
                    height: `${(BH / 300) * 100}%`,
                    opacity: glow(id),
                    borderColor: on
                      ? (b.tone ?? palette.bone)
                      : palette.lineStrong,
                    boxShadow:
                      on && b.tone ? `0 0 0 4px ${b.tone}14` : undefined,
                  }}
                >
                  <p className="truncate text-[clamp(14px,1.45vw,19px)] leading-tight font-bold tracking-[-0.02em]">
                    {b.label}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[clamp(11.5px,1vw,13.5px)] leading-snug text-subtle">
                    {b.sub}
                  </p>
                </div>
              );
            })}
          </div>

          {/* small screens: the same flow, top to bottom */}
          <ol
            className="relative mt-6 space-y-2.5 lg:hidden"
            aria-label={`Flow in ${m.label} mode`}
          >
            <span
              className="absolute top-5 bottom-5 left-[19px] w-px bg-line"
              aria-hidden
            />
            <span
              className="absolute top-5 bottom-5 left-[19px] w-px origin-top bg-fg"
              style={{ transform: "scaleY(var(--d, 1))" }}
              aria-hidden
            />
            {steps.map((id, k) => {
              const b = BOX[id];
              return (
                <li
                  key={`${mode}-${id}`}
                  className="swap relative flex items-center gap-4"
                  style={{
                    opacity: `clamp(0.3, calc(0.3 + (var(--d, 1) - ${k / (steps.length - 1)}) * 9), 1)`,
                  }}
                >
                  <span
                    className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full border bg-bg text-[12px] font-mono"
                    style={{ borderColor: b.tone ?? palette.bone }}
                  >
                    {k + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[16px] font-bold">
                      {b.label}
                    </span>
                    <span className="block text-[13px] text-subtle">
                      {b.sub}
                    </span>
                  </span>
                </li>
              );
            })}
            {mode === "auto" && (
              <li className="swap pl-14 text-[12.5px] text-subtle">
                You are skipped when every check passes.
              </li>
            )}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 pb-20 sm:px-8 sm:pb-28">
        {/* the close: start where it can do no harm */}
        <div
          id="demo"
          className="scroll-mt-24 border-t border-line pt-16 sm:pt-24"
        >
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
                It watches every surface and changes nothing. After a week, read
                what it would have done, then choose how far it goes.
              </p>
            </In>
            <In delay={120} className="flex flex-wrap gap-3 md:justify-end">
              <ButtonLink href="mailto:hello@example.com">
                Book a demo
              </ButtonLink>
              <ButtonLink href="/dashboard" variant="secondary">
                Open the live console
              </ButtonLink>
            </In>
          </div>
        </div>
      </section>
    </>
  );
}
