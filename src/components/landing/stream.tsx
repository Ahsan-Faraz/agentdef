"use client";

import { useEffect, useRef, useState } from "react";
import { palette } from "@/lib/palette";
import { cn } from "@/lib/utils";

/**
 * The hero's one moving idea: the background hum of every surface streams past a "now" line.
 * Every few seconds one signal turns hostile, gets caught on the line, investigated, and resolved.
 * One event at a time. Canvas for the particles, DOM for the caption so the type stays crisp.
 */

type Ev = { surface: string; what: string; verdict: string; tone: "ok" | "wait"; t: string };
const EVENTS: Ev[] = [
  { surface: "Identity", what: "Sign-in from Lagos, 4 min after Berlin", verdict: "Sessions revoked", tone: "ok", t: "6.9 s" },
  { surface: "Network", what: "Proxy talking straight to the database", verdict: "Blocked at the router", tone: "ok", t: "13.4 s" },
  { surface: "AI agents", what: "Support agent tried to export the database", verdict: "Held for you", tone: "wait", t: "2.1 s" },
  { surface: "Applications", what: "UNION SELECT inside a search query", verdict: "Source blocked", tone: "ok", t: "3.6 s" },
  { surface: "Hosts", what: "Word spawned encoded PowerShell", verdict: "Host isolated", tone: "ok", t: "8.2 s" },
  { surface: "Data", what: "48,000 rows read at 03:00", verdict: "Held for you", tone: "wait", t: "4.4 s" },
];

type Phase = "idle" | "approach" | "investigate" | "verdict" | "release";
const DUR: Record<Phase, number> = { idle: 0.7, approach: 1.15, investigate: 1.8, verdict: 2.4, release: 1.1 };
const NEXT: Record<Phase, Phase> = { idle: "approach", approach: "investigate", investigate: "verdict", verdict: "release", release: "idle" };

const LAYERS = [
  { speed: 16, len: 1.5, h: 1, a: 0.14 },
  { speed: 34, len: 4, h: 1, a: 0.28 },
  { speed: 70, len: 10, h: 1.5, a: 0.5 },
];

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

export function Stream({ className }: { className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ui, setUi] = useState<{ i: number; phase: Phase; x: number; y: number }>({ i: 0, phase: "idle", x: 0, y: 0 });

  useEffect(() => {
    const host = wrap.current!;
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let lineX = 0;
    let parts: { x: number; y: number; z: number }[] = [];
    // deterministic noise so server and client never disagree and every visit looks the same
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

    const size = () => {
      const r = host.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      lineX = Math.round(w * (w < 640 ? 0.2 : 0.52));
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed = 7;
      const n = Math.round(Math.min(620, (w * h) / 420));
      parts = Array.from({ length: n }, () => ({ x: rnd() * w, y: 6 + rnd() * (h - 12), z: rnd() < 0.5 ? 0 : rnd() < 0.6 ? 1 : 2 }));
    };
    size();

    // the hostile signal
    let ev = 0;
    let phase: Phase = "idle";
    let pt = 0; // seconds into the phase
    let ty = 0;
    let tx = 0;
    const startPhase = (p: Phase) => {
      phase = p;
      pt = 0;
      if (p === "approach") {
        ty = Math.round(h * (h < 280 ? 0.42 + rnd() * 0.16 : 0.28 + rnd() * 0.44));
      }
      if (p === "idle") ev = (ev + 1) % EVENTS.length;
      setUi({ i: ev, phase: p, x: lineX, y: ty });
    };

    const draw = (dt: number) => {
      ctx.clearRect(0, 0, w, h);

      // the hum
      for (const p of parts) {
        const L = LAYERS[p.z];
        p.x += L.speed * dt;
        if (p.x > w + 12) p.x = -12;
        const near = Math.abs(p.x - lineX) < 46 ? 1.9 : 1;
        ctx.fillStyle = `rgba(237,237,234,${Math.min(0.9, L.a * near)})`;
        ctx.fillRect(p.x - L.len, p.y, L.len, L.h);
      }

      // the "now" line
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(237,237,234,0)");
      g.addColorStop(0.5, "rgba(237,237,234,0.55)");
      g.addColorStop(1, "rgba(237,237,234,0)");
      ctx.fillStyle = g;
      ctx.fillRect(lineX, 0, 1, h);

      if (phase === "idle") return;
      const k = Math.min(1, pt / DUR[phase]);
      const tone = EVENTS[ev].tone === "ok" ? palette.ok : palette.wait;

      if (phase === "approach") {
        tx = lineX - 340 * (1 - easeOut(k));
      } else if (phase === "release") {
        tx = lineX + 90 * k * k;
      } else {
        tx = lineX;
      }
      const color = phase === "approach" || phase === "investigate" ? palette.threat : tone;
      const alpha = phase === "release" ? 1 - k : 1;
      ctx.globalAlpha = alpha;

      // trail
      if (phase === "approach") {
        const tg = ctx.createLinearGradient(tx - 120, 0, tx, 0);
        tg.addColorStop(0, "rgba(229,72,77,0)");
        tg.addColorStop(1, "rgba(229,72,77,0.85)");
        ctx.fillStyle = tg;
        ctx.fillRect(tx - 120, ty - 0.75, 120, 1.5);
      }

      // pulse while the agent works
      if (phase === "investigate") {
        const q = (pt % 0.9) / 0.9;
        ctx.strokeStyle = `rgba(229,72,77,${0.6 * (1 - q)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(tx, ty, 6 + q * 34, 0, Math.PI * 2);
        ctx.stroke();
      }

      // reticle snaps on when caught
      if (phase !== "approach") {
        const s = phase === "investigate" ? 18 - 6 * easeOut(Math.min(1, pt / 0.35)) : 12;
        const arm = 5;
        ctx.strokeStyle = phase === "investigate" ? palette.bone : color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const cx = tx + sx * s;
          const cy = ty + sy * s;
          ctx.moveTo(cx - sx * arm, cy);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx, cy - sy * arm);
        }
        ctx.stroke();
      }

      ctx.fillStyle = color;
      ctx.fillRect(tx - 2.5, ty - 2.5, 5, 5);
      ctx.globalAlpha = 1;
    };

    if (reduced) {
      ev = 0;
      ty = Math.round(h * 0.45);
      phase = "verdict";
      pt = DUR.verdict;
      draw(0);
      const r0 = requestAnimationFrame(() => setUi({ i: 0, phase: "verdict", x: lineX, y: ty }));
      return () => cancelAnimationFrame(r0);
    }

    let raf = 0;
    let last = 0;
    let running = false;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      pt += dt;
      if (pt >= DUR[phase]) startPhase(NEXT[phase]);
      draw(dt);
      raf = requestAnimationFrame(tick);
    };
    const play = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const pause = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    let visible = false;
    const sync = () => (visible && !document.hidden ? play() : pause());
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(host);
    document.addEventListener("visibilitychange", sync);
    const ro = new ResizeObserver(() => {
      size();
      draw(0);
    });
    ro.observe(host);

    return () => {
      pause();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  const e = EVENTS[ui.i];
  const shown = ui.phase === "investigate" || ui.phase === "verdict";
  const resolved = ui.phase === "verdict";

  return (
    <div ref={wrap} className={cn("relative h-[clamp(200px,27vh,320px)] w-full", className)}>
      <canvas
        ref={canvas}
        aria-hidden
        className="absolute inset-0 h-full w-full [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"
      />
      <span aria-hidden className="absolute -top-6 font-mono text-[10px] tracking-[0.12em] text-faint uppercase" style={{ left: ui.x || "52%", transform: "translateX(-50%)" }}>
        now
      </span>

      {/* caption, anchored to the caught signal */}
      <div
        aria-live="polite"
        className={cn(
          "pointer-events-none absolute w-[min(320px,72vw)] pl-7 transition-[opacity,transform] duration-500 ease-[var(--ease-out-quint)]",
          shown ? "translate-x-0 opacity-100" : "translate-x-2 opacity-0",
        )}
        style={{ left: ui.x, top: ui.y, translate: "0 -50%" }}
      >
        <div className="rounded-[12px] border border-line bg-bg/80 px-4 py-3 backdrop-blur-md">
        <p className="font-mono text-[10.5px] tracking-[0.1em] text-subtle uppercase">{e.surface}</p>
        <p className="mt-1 text-[15px] leading-snug font-medium text-fg sm:text-[16px]">{e.what}</p>
        <p className="mt-1.5 h-4 font-mono text-[11px]">
          {resolved ? (
            <span key="v" className={cn("swap inline-flex items-center gap-1.5", e.tone === "ok" ? "text-ok" : "text-wait")}>
              <span className="size-1.5 rounded-full bg-current" />
              {e.verdict} · {e.t}
            </span>
          ) : (
            <span key="i" className="text-muted">
              investigating<span className="dots" />
            </span>
          )}
        </p>
        </div>
      </div>
    </div>
  );
}
