"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { palette } from "@/lib/palette";
import { cn } from "@/lib/utils";

/**
 * The hero's moving idea: a dark dot-sphere.
 * At rest only its top shows, a horizon under the headline. Scrolling lifts it into a full globe.
 * When an alert lands, light ripples out through the dots: red while the agent investigates,
 * then one green (or amber, held for a human) wave when it is resolved. No labels on the globe;
 * one fixed log line says what happened.
 *
 * Canvas for the sphere, DOM for the log line so the type stays crisp. No libraries.
 * `progress` is the hero's scroll progress (0 → 1), written by the hero's useScene.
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

type Phase = "flare" | "investigate" | "verdict" | "fade";
const DUR: Record<Phase, number> = { flare: 0.9, investigate: 1.9, verdict: 2.3, fade: 0.9 };
const NEXT: Record<Phase, Phase> = { flare: "investigate", investigate: "verdict", verdict: "fade", fade: "flare" };

const TILT = 0.42; // north leans toward the viewer
const SPIN = 0.07; // rad / s

type V3 = [number, number, number];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// world → camera: spin around y, then tilt around x
function toCam([x, y, z]: V3, yaw: number): V3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const ct = Math.cos(TILT);
  const st = Math.sin(TILT);
  return [x1, y * ct - z1 * st, y * st + z1 * ct];
}
// camera → world, the exact inverse
function toWorld([x, y, z]: V3, yaw: number): V3 {
  const ct = Math.cos(TILT);
  const st = Math.sin(TILT);
  const y1 = y * ct + z * st;
  const z1 = -y * st + z * ct;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  return [x * cy - z1 * sy, y1, x * sy + z1 * cy];
}

// abstract "land": a few crossed waves, so the sphere has texture without pretending to be a real map
function land([x, y, z]: V3) {
  return Math.sin(x * 3.1 + 1.7) * Math.cos(y * 2.6 - 0.4) + Math.sin(z * 3.7 + x * 1.3) * 0.7 + Math.cos(y * 5.2 + z * 2.1) * 0.25;
}

export function Globe({ progress, anchor, className }: { progress: RefObject<number>; anchor: RefObject<HTMLElement | null>; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [ui, setUi] = useState<{ i: number; phase: Phase }>({ i: 0, phase: "flare" });

  useEffect(() => {
    const host = wrap.current!;
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


    // deterministic noise so every visit looks the same
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

    let w = 0;
    let h = 0;
    let apex = 0;
    let mobile = false;
    let dpr = 1;

    const size = () => {
      const r = host.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      mobile = w < 768;
      const a = anchor.current;
      apex = a ? Math.max(a.offsetTop + a.offsetHeight + (mobile ? 64 : 92), h * 0.6) : h * 0.72;
      apex = Math.min(apex, h - 90);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
    };

    // where the sphere sits for a given scroll progress
    const frame = (p: number) => {
      const t = smooth(0.04, 0.62, p);
      const depth = Math.max(80, h - apex); // how much of the cap shows at rest
      const half = w / 2 + w * 0.06; // arc must leave the screen past both edges
      const R0 = Math.max(w * 0.8, h * 1.15, (half * half) / (2 * depth));
      const R1 = mobile ? Math.min(w * 0.44, h * 0.3) : Math.min(w * 0.27, h * 0.38);
      const R = lerp(R0, R1, t);
      const cx = lerp(w / 2, mobile ? w / 2 : w * 0.66, t);
      const cy = lerp(apex + R0, mobile ? h * 0.62 : h * 0.53, t);
      return { R, cx, cy, t };
    };

    let yaw = 0.6;
    let ev = 0;
    let phase: Phase = "flare";
    let pt = 0;
    let alert: V3 = [0, 0, 1]; // world position of the live alert

    // put the next alert somewhere on the visible part of the sphere
    const place = () => {
      const { R, cy } = frame(progress.current ?? 0);
      // v is height on the disc (-1 top, 1 bottom); keep it on the part that is on screen
      const vMax = Math.max(-0.96, Math.min(0.45, (h - 70 - cy) / R));
      const vMin = vMax > -0.5 ? -0.6 : Math.max(-0.97, vMax - 0.04);
      const v = lerp(vMin, vMax, rnd());
      const uSpan = Math.sqrt(Math.max(0, 0.9 - v * v));
      const u = (rnd() * 2 - 1) * Math.min(uSpan, 0.5, (w * 0.22) / R);
      const z = Math.sqrt(Math.max(0.05, 1 - u * u - v * v));
      alert = toWorld([u, v, z], yaw);
    };

    const startPhase = (next: Phase) => {
      if (next === "flare") {
        ev = (ev + 1) % EVENTS.length;
        place();
      }
      phase = next;
      pt = 0;
      setUi({ i: ev, phase: next });
    };

    const draw = () => {
      const p = progress.current ?? 0;
      const { R, cx, cy, t } = frame(p);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // halo
      const halo = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.22);
      halo.addColorStop(0, "rgba(237,237,234,0.10)");
      halo.addColorStop(1, "rgba(237,237,234,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      // body: lit from the upper left
      const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.05, cx, cy, R);
      body.addColorStop(0, "#1c1c1f");
      body.addColorStop(0.7, "#0f0f11");
      body.addColorStop(1, "#0a0a0b");
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();

      // ripple: rings of light that travel through the dots from the alert
      const tone = EVENTS[ev].tone === "ok" ? palette.ok : palette.wait;
      const hunting = phase === "flare" || phase === "investigate";
      const T = phase === "flare" ? pt : phase === "investigate" ? DUR.flare + pt : 0;
      const rings: { f: number; a: number }[] = [];
      if (hunting) {
        for (let n = 0; n < 3; n++) {
          const age = T - n * 1.05;
          if (age < 0) continue;
          const f = age / 1.7;
          if (f <= 1) rings.push({ f, a: (1 - f) * 0.95 });
        }
      } else if (phase === "verdict") {
        const f = pt / 1.5;
        if (f <= 1) rings.push({ f, a: (1 - f) * 1 });
      }
      const core = hunting ? 0.55 + 0.35 * Math.sin(T * 6) : phase === "verdict" ? 1 : 1 - pt / DUR.fade;
      const rippleColor = hunting ? palette.threat : tone;
      const maxAng = clamp(230 / R, 0.06, 0.6); // ripple reach, about 230 px on screen
      const [ax0, ay0, az0] = alert;

      // dots: an even halftone grid on screen, anchored to the sphere's centre.
      // Each dot reads the land pattern at its point on the turning sphere, so land drifts
      // across the dots and the horizon is as dense as the whole globe.
      const gap = mobile ? 9 : clamp(R / 30, 10, 12);
      const cyw = Math.cos(yaw);
      const syw = Math.sin(yaw);
      const ct = Math.cos(TILT);
      const st = Math.sin(TILT);
      const j0 = Math.ceil((Math.max(0, cy - R) - cy) / gap);
      const j1 = Math.floor((Math.min(h, cy + R) - cy) / gap);
      for (let j = j0; j <= j1; j++) {
        const sy = cy + j * gap;
        const v = (sy - cy) / R;
        const hw = Math.sqrt(Math.max(0, 1 - v * v)) * R;
        const off = (j & 1) * gap * 0.5; // stagger rows for a hex look
        const i0 = Math.ceil((Math.max(0, cx - hw) - cx - off) / gap);
        const i1 = Math.floor((Math.min(w, cx + hw) - cx - off) / gap);
        for (let i = i0; i <= i1; i++) {
          const sx = cx + i * gap + off;
          const u = (sx - cx) / R;
          const zz = 1 - u * u - v * v;
          if (zz <= 0.0004) continue;
          const z = Math.sqrt(zz);
          // camera → world (inverse tilt, then inverse spin)
          const y1 = v * ct + z * st;
          const z1 = -v * st + z * ct;
          const wx = u * cyw - z1 * syw;
          const wz = u * syw + z1 * cyw;
          const isLand = land([wx, y1, wz]) > -0.15;
          const shade = Math.pow(z, 0.7);
          ctx.globalAlpha = isLand ? 0.95 * shade : 0.2 * shade;
          ctx.fillStyle = isLand ? palette.fg : palette.muted;
          const k = (isLand ? 2.1 : 1.3) * (0.55 + 0.45 * z);
          ctx.fillRect(sx - k / 2, sy - k / 2, k, k);
          // lit by the ripple?
          const dot = wx * ax0 + y1 * ay0 + wz * az0;
          if (dot > 0.6) {
            const n = Math.acos(Math.min(1, dot)) / maxAng;
            if (n < 1.15) {
              let lit = n < 0.22 ? core * (1 - n / 0.22) : 0;
              for (const r of rings) {
                const g = (n - r.f) / 0.13;
                lit = Math.max(lit, r.a * Math.exp(-g * g));
              }
              if (lit > 0.03) {
                ctx.globalAlpha = Math.min(1, lit) * (0.65 + 0.35 * shade);
                ctx.fillStyle = rippleColor;
                const kk = 1.8 + lit * 2;
                ctx.fillRect(sx - kk / 2, sy - kk / 2, kk, kk);
              }
            }
          }
        }
      }
      ctx.globalAlpha = 1;

      // rim
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(237,237,234,0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // the agent's orbit, only once the globe is whole
      if (t > 0.6) {
        const o = smooth(0.6, 1, t);
        ctx.save();
        ctx.globalAlpha = 0.35 * o;
        ctx.strokeStyle = palette.muted;
        ctx.setLineDash([2, 6]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, R * 1.3, R * 0.36, -0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        const a = yaw * 2.2;
        const ox = cx + Math.cos(a) * R * 1.3 * Math.cos(-0.22) - Math.sin(a) * R * 0.36 * Math.sin(-0.22);
        const oy = cy + Math.cos(a) * R * 1.3 * Math.sin(-0.22) + Math.sin(a) * R * 0.36 * Math.cos(-0.22);
        const behind = Math.sin(a) < 0 && Math.hypot(ox - cx, oy - cy) < R;
        ctx.globalAlpha = (behind ? 0.15 : 1) * o;
        ctx.fillStyle = palette.fg;
        ctx.beginPath();
        ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // the alert itself: one small point, the ripple does the talking
      const [ax, ay, az] = toCam(alert, yaw);
      const px = cx + ax * R;
      const py = cy + ay * R;
      if (az > 0.04 && py < h - 4 && phase !== "fade") {
        ctx.fillStyle = hunting ? palette.threat : tone;
        ctx.beginPath();
        ctx.arc(px, py, clamp(R / 420, 0.85, 1.4) * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // the log line: above the horizon at rest, under the globe once it is whole
      const el = log.current;
      if (el) {
        const lw = el.offsetWidth;
        const above = cy - R - 30 - el.offsetHeight / 2;
        const below = cy + R + 26;
        const y = t < 0.5 ? above : below;
        const x = clamp(cx - lw / 2, 16, w - lw - 16);
        el.style.transform = `translate3d(${x}px, ${clamp(y, 70, h - el.offsetHeight - 12)}px, 0)`;
        el.style.opacity = String(1 - Math.sin(Math.PI * t) * 1.6 > 0 ? 1 - Math.sin(Math.PI * t) * 1.6 : 0);
      }
    };

    size();
    place();

    if (reduced) {
      phase = "verdict";
      pt = DUR.verdict;
      let lastP = -1;
      let raf = 0;
      const still = () => {
        const p = progress.current ?? 0;
        if (p !== lastP) {
          lastP = p;
          draw();
        }
        raf = requestAnimationFrame(still);
      };
      raf = requestAnimationFrame(() => {
        setUi({ i: 0, phase: "verdict" });
        still();
      });
      const ro = new ResizeObserver(() => {
        size();
        lastP = -1;
      });
      ro.observe(host);
      return () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
      };
    }

    let raf = 0;
    let last = 0;
    let running = false;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      // same on-screen speed at any size: a huge horizon turns slower than the whole globe
      yaw += SPIN * dt * Math.min(1, 380 / frame(progress.current ?? 0).R);
      pt += dt;
      if (pt >= DUR[phase]) startPhase(NEXT[phase]);
      draw();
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
      draw();
    });
    ro.observe(host);

    return () => {
      pause();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [progress, anchor]);

  const e = EVENTS[ui.i];
  const resolved = ui.phase === "verdict" || ui.phase === "fade";

  return (
    <div ref={wrap} className={cn("pointer-events-none", className)} aria-hidden>
      <canvas ref={canvas} className="absolute inset-0" />
      <div ref={log} className="absolute top-0 left-0 flex w-max items-center gap-3 whitespace-nowrap will-change-transform">
        <span className={cn("size-1.5 shrink-0 rounded-full", resolved ? (e.tone === "ok" ? "bg-ok" : "bg-wait") : "beat bg-threat")} />
        <span key={`${ui.i}-${resolved}`} className="swap flex items-center gap-3">
          <span className="font-mono text-[11.5px] tracking-[0.1em] text-subtle uppercase">{e.surface}</span>
          <span className="h-px w-5 bg-line-strong" />
          <span className={cn("text-[14px] font-medium", resolved ? (e.tone === "ok" ? "text-ok" : "text-wait") : "text-fg")}>
            {resolved ? e.verdict : <span className="dots">Investigating</span>}
          </span>
          {resolved && <span className="font-mono text-[11.5px] text-faint">{e.t}</span>}
        </span>
      </div>
    </div>
  );
}
