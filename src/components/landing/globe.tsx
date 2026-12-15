"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { palette } from "@/lib/palette";
import { cn } from "@/lib/utils";

/**
 * The hero's moving idea: a dark dot-sphere.
 * At rest only its top shows, a horizon under the headline. Scrolling lifts it into a full globe.
 * Alerts flare on its surface one at a time: caught (red), investigated (the agent's ring and evidence
 * threads), then resolved (green, or amber when it waits for a human).
 *
 * Canvas for the sphere, DOM for the caption so the type stays crisp. No libraries.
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

const N = 14000; // dots on the sphere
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
  const tag = useRef<HTMLDivElement>(null);
  const [ui, setUi] = useState<{ i: number; phase: Phase }>({ i: 0, phase: "flare" });

  useEffect(() => {
    const host = wrap.current!;
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // fibonacci sphere, split into land and sea once
    const pts: { p: V3; land: boolean }[] = [];
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const p: V3 = [Math.cos(ga * i) * r, y, Math.sin(ga * i) * r];
      pts.push({ p, land: land(p) > 0 });
    }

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
      apex = a ? Math.max(a.offsetTop + a.offsetHeight + (mobile ? 40 : 56), h * 0.6) : h * 0.72;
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
    let threads: V3[] = []; // evidence points, world space

    // put the next alert somewhere on the visible part of the sphere
    const place = () => {
      const { R, cy } = frame(progress.current ?? 0);
      // v is height on the disc (-1 top, 1 bottom); keep it on the part that is on screen
      const vMax = Math.max(-0.96, Math.min(0.45, (h - 70 - cy) / R));
      const vMin = vMax > -0.5 ? -0.6 : Math.max(-0.97, vMax - 0.04);
      const v = lerp(vMin, vMax, rnd());
      const uSpan = Math.sqrt(Math.max(0, 0.9 - v * v));
      const u = (rnd() * 2 - 1) * Math.min(uSpan, 0.55, (w * 0.32) / R);
      const z = Math.sqrt(Math.max(0.05, 1 - u * u - v * v));
      alert = toWorld([u, v, z], yaw);
      threads = [0, 1, 2].map(() => {
        // short threads, at most ~70 px, below the point so they never cross the label
        const du = (rnd() * 2 - 1) * Math.min(0.22, 70 / R);
        const dv = (0.3 + rnd() * 0.7) * Math.min(0.12, 45 / R);
        const uu = clamp(u + du, -0.95, 0.95);
        const vv = clamp(v + dv, -0.95, 0.95);
        return toWorld([uu, vv, Math.sqrt(Math.max(0.05, 1 - uu * uu - vv * vv))], yaw);
      });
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

      // dots
      const s = clamp(R / 320, 1.2, 2.2);
      for (const d of pts) {
        const [x, y, z] = toCam(d.p, yaw);
        if (z <= 0.02) continue;
        const sy = cy + y * R;
        if (sy > h + 4 || sy < -4) continue;
        const sx = cx + x * R;
        if (sx < -4 || sx > w + 4) continue;
        const shade = Math.pow(z, 0.7);
        ctx.globalAlpha = d.land ? 0.9 * shade : 0.2 * shade;
        ctx.fillStyle = d.land ? palette.fg : palette.muted;
        const k = d.land ? 1.3 * s : 0.9 * s;
        ctx.fillRect(sx - k / 2, sy - k / 2, k, k);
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

      // the live alert
      const [ax, ay, az] = toCam(alert, yaw);
      const px = cx + ax * R;
      const py = cy + ay * R;
      const seen = az > 0.04 && py < h - 6;
      const k = clamp(R / 420, 0.85, 1.4);
      const tone = EVENTS[ev].tone === "ok" ? palette.ok : palette.wait;
      const fadeOut = phase === "fade" ? 1 - pt / DUR.fade : 1;

      // label: placed first, so the dots behind it can be cleared and the type stays crisp
      let note: { dir: number; below: boolean; ex: number; ey: number; end: number } | null = null;
      const el = tag.current;
      if (el) {
        const tw = el.offsetWidth;
        const th = el.offsetHeight;
        const show = seen && phase !== "flare";
        const dir = px + 48 + tw < w - 16 ? 1 : -1;
        const below = py - th - 40 < Math.max(cy - R, 0) + 8;
        const ex = px + dir * 28;
        const ey = below ? py + 28 : py - 28;
        const x = clamp(dir === 1 ? ex + 6 : ex - 6 - tw, 12, w - tw - 12);
        const y = clamp(below ? ey + 7 : ey - th - 7, 12, h - th - 12);
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        el.style.opacity = show ? String(fadeOut) : "0";
        if (show) {
          note = { dir, below, ex, ey, end: dir === 1 ? x + tw : x };
          // soft knock-out: the sphere's own dark, feathered, under the text
          ctx.save();
          ctx.globalAlpha = 0.92 * fadeOut;
          ctx.fillStyle = "#0c0c0e";
          ctx.shadowColor = "#0c0c0e";
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.roundRect(x - 10, y - 6, tw + 20, th + 12, 10);
          ctx.fill();
          ctx.restore();
        }
      }

      if (seen) {
        ctx.save();
        ctx.globalAlpha = fadeOut;
        if (phase === "flare") {
          const q = pt / DUR.flare;
          for (const off of [0, 0.5]) {
            const r = ((q + off) % 1) * 26 * k;
            ctx.globalAlpha = (1 - ((q + off) % 1)) * 0.8;
            ctx.strokeStyle = palette.threat;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        if (phase === "investigate") {
          const q = pt / DUR.investigate;
          // evidence threads reach out one by one
          threads.forEach((tp, i) => {
            const [tx, ty, tz] = toCam(tp, yaw);
            if (tz <= 0.04) return;
            const ex = cx + tx * R;
            const ey = cy + ty * R;
            const g = clamp(q * 3 - i * 0.6);
            if (g <= 0) return;
            ctx.globalAlpha = 0.7;
            ctx.strokeStyle = palette.fg;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(lerp(px, ex, g), lerp(py, ey, g));
            ctx.stroke();
            if (g >= 1) {
              ctx.fillStyle = palette.fg;
              ctx.fillRect(ex - 2, ey - 2, 4, 4);
            }
          });
          ctx.globalAlpha = 1;
          ctx.strokeStyle = palette.fg;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 4]);
          ctx.lineDashOffset = -pt * 18;
          ctx.beginPath();
          ctx.arc(px, py, 15 * k, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (phase === "verdict" || phase === "fade") {
          const q = smooth(0, 0.35, phase === "verdict" ? pt : DUR.verdict);
          ctx.strokeStyle = tone;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, lerp(15, 11, q) * k, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 0.3 * fadeOut;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, lerp(15, 22, q) * k, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = fadeOut;
        }
        ctx.fillStyle = phase === "verdict" || phase === "fade" ? tone : palette.threat;
        ctx.beginPath();
        ctx.arc(px, py, 3.6 * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // the hairline leader, drawn over the point's rings
      if (note) {
        ctx.save();
        ctx.globalAlpha = 0.6 * fadeOut;
        ctx.strokeStyle = palette.fg;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + note.dir * 9 * k, py + (note.below ? 9 : -9) * k);
        ctx.lineTo(note.ex, note.ey);
        ctx.lineTo(note.end, note.ey);
        ctx.stroke();
        ctx.restore();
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
      yaw += SPIN * dt;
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
      <div ref={tag} className="absolute top-0 left-0 w-max opacity-0 transition-opacity duration-300 will-change-transform">
        <p className="font-mono text-[11px] tracking-[0.08em] text-subtle uppercase">
          {e.surface}
          {resolved && <span className="text-faint"> · {e.t}</span>}
        </p>
        <p className={cn("mt-0.5 text-[15px] font-semibold tracking-[-0.01em]", resolved ? (e.tone === "ok" ? "text-ok" : "text-wait") : "text-fg")}>
          {resolved ? e.verdict : <span className="dots">Investigating</span>}
        </p>
      </div>
    </div>
  );
}
