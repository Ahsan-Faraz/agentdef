"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { Blocked, Expiry, Investigation, PortSweep, Policy, Signature, type Mode } from "@/components/landing/incident-stages";

const steps = [
  {
    t: "T+0.000s",
    title: "A packet arrives.",
    body: "203.0.113.47 starts knocking on every door of your public edge: 1,024 ports in 2.1 seconds. To a firewall, each one is just a connection attempt.",
  },
  {
    t: "T+0.412s",
    title: "The sensor flags it.",
    body: "Suricata, reading a mirror of your traffic against 53,215 rules, matches a stealth-scan signature. Nothing is blocked yet. An alert is a question, not an answer.",
  },
  {
    t: "T+3.800s",
    title: "The agent investigates.",
    body: "Aegis pulls the flow records, the asset map and the source's history, then writes down what it sees with the evidence attached. It reads attacker-controlled text without ever taking orders from it.",
  },
  {
    t: "T+6.200s",
    title: "Policy decides how far it may go.",
    body: "Hard rules come first: some assets are never touched, whatever the agent thinks. Then your mode decides: block on its own, wait for a person, or only record.",
  },
  {
    t: "T+6.900s",
    title: "Blocked at the router.",
    body: "The address is dropped at the edge router. Under seven seconds from the first packet, against hours for a typical SOC triage queue.",
  },
  {
    t: "T+30:00",
    title: "Then it lets go.",
    body: "Every block expires on its own unless a person extends it. Each step is in the audit log, sealed with the evidence behind it.",
  },
];

export function Incident() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const reduced = useReducedMotion();
  const [state, setState] = useState({ idx: 0, p: 0 });
  const [mode, setMode] = useState<Mode>("auto");

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const line = vh * 0.55;
      let idx = 0;
      let p = 0;
      refs.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.top <= line) {
          idx = i;
          p = Math.min(1, Math.max(0, (line - r.top) / (r.height * 0.62)));
        }
      });
      const rp = Math.round(p * 200) / 200;
      setState((s) => (s.idx === idx && s.p === rp ? s : { idx, p: rp }));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const pFor = (i: number) => (reduced ? 1 : i < state.idx ? 1 : i > state.idx ? 0 : state.p);

  const stage = (i: number, p: number) => {
    switch (i) {
      case 0:
        return <PortSweep p={p} />;
      case 1:
        return <Signature p={p} />;
      case 2:
        return <Investigation p={p} />;
      case 3:
        return <Policy p={Math.max(p, 0.6)} mode={mode} setMode={setMode} />;
      case 4:
        return <Blocked p={p} mode={mode} />;
      default:
        return <Expiry p={p} />;
    }
  };

  const total = ((state.idx + state.p) / steps.length) * 100;

  return (
    <section id="incident" className="relative border-b border-border">
      <div className="mx-auto max-w-[1320px] px-6">
        <header className="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-16 md:py-24 lg:grid-cols-12 lg:gap-8">
          <p className="font-mono text-xs text-subtle lg:col-span-3">
            T+0.000 <span className="text-brand">→</span> T+30:00
          </p>
          <div className="lg:col-span-9">
            <h2 className="max-w-4xl text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.98] font-medium tracking-[-0.045em] text-balance">
              One attack, from first packet to the block lifting itself.
            </h2>
            <p className="mt-6 max-w-xl text-lg text-muted">
              A real run from the lab: an Nmap sweep against the public edge. Scroll, and the page plays it back at the
              pace you read.
            </p>
          </div>
        </header>

        <div className="relative grid grid-cols-[minmax(0,1fr)] lg:grid-cols-12 lg:gap-8">
          {/* scrolling steps */}
          <div className="relative lg:col-span-5">
            {/* progress rail */}
            <div aria-hidden className="absolute top-0 bottom-0 left-0 hidden w-px bg-border lg:block">
              <div className="w-px bg-brand" style={{ height: `${total}%` }} />
            </div>
            {steps.map((s, i) => (
              <div
                key={s.t}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                className={cn(
                  "border-b border-border py-14 transition-opacity duration-500 last:border-b-0 lg:flex lg:min-h-[92vh] lg:flex-col lg:justify-start lg:border-b-0 lg:pt-[12vh] lg:pb-0 lg:pl-10",
                  i === state.idx ? "lg:opacity-100" : "lg:opacity-35",
                )}
              >
                <p className={cn("font-mono text-sm tabular-nums transition-colors", i <= state.idx ? "text-brand-light" : "text-subtle")}>
                  {s.t}
                </p>
                <h3 className="mt-4 text-3xl leading-tight font-medium tracking-[-0.03em] sm:text-4xl">{s.title}</h3>
                <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">{s.body}</p>
                {/* phones and tablets: the stage sits right under its text */}
                <div className="mt-10 lg:hidden">{stage(i, pFor(i))}</div>
              </div>
            ))}
          </div>

          {/* sticky stage */}
          <div className="hidden lg:col-span-7 lg:block">
            <div className="sticky top-0 flex h-screen items-center py-24">
              <div className="relative w-full">
                <div className="mb-6 flex items-center justify-between font-mono text-[11px] tracking-wide text-subtle uppercase">
                  <span>
                    step {String(state.idx + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
                  </span>
                  <span className="text-brand-light tabular-nums">{steps[state.idx].t}</span>
                </div>
                <div key={state.idx} className="stage-in">
                  {stage(state.idx, pFor(state.idx))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
