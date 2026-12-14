"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/hooks/use-in-view";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------
   An animated map of one network. It loops one incident every 13 s:
   normal traffic → attacker sweep → sensor alert → agent investigates
   → policy check → router block. Everything derives from one clock t,
   so the server renders frame 0 and the browser takes over.
------------------------------------------------------------------- */

const LOOP = 13;
const T0 = 2; // attack starts
const BLOCK = T0 + 6.9; // router enforces

type Pt = [number, number];

/* horizontal layout coordinates (viewBox 1200 × 470) */
const N = {
  c1: [90, 110] as Pt,
  c2: [90, 225] as Pt,
  atk: [90, 345] as Pt,
  rtr: [345, 225] as Pt,
  prx: [585, 225] as Pt,
  sen: [585, 375] as Pt,
  auth: [830, 110] as Pt,
  api: [830, 225] as Pt,
  agent: [830, 375] as Pt,
  db: [1090, 225] as Pt,
};
const TAP: Pt = [465, 225];

const zones = [
  { label: "internet", from: 0, to: 220 },
  { label: "edge", from: 220, to: 465 },
  { label: "dmz", from: 465, to: 705 },
  { label: "app", from: 705, to: 960 },
  { label: "data", from: 960, to: 1200 },
];

const steps = [
  { at: T0, title: "An outside address sweeps your edge", body: "1,024 ports in 2.1 seconds." },
  { at: T0 + 0.4, title: "The sensor raises an alert", body: "A stealth-scan signature matches." },
  { at: T0 + 1.2, title: "The agent reads the evidence", body: "Flows, asset map, source history." },
  { at: T0 + 3.8, title: "Policy clears the block", body: "Not a protected asset. Confidence high." },
  { at: T0 + 4.6, title: "The router drops the attacker", body: "Normal traffic never notices." },
];

const thoughts = ["reading flow records…", "checking source history…", "matching the asset map…", "verdict: reconnaissance"];

/* ---------- geometry helpers ---------- */

function along(pts: Pt[], f: number): Pt {
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(l);
    total += l;
  }
  let d = Math.min(Math.max(f, 0), 1) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] ? d / lens[i] : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    }
    d -= lens[i];
  }
  return pts[pts.length - 1];
}

const ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const win = (t: number, a: number, b: number) => t >= a && t < b;

export function HeroDiagram() {
  const ref = useRef<HTMLDivElement>(null);
  const live = useInView(ref);
  const reduced = useReducedMotion();
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  const [vertical, setVertical] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setVertical(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    if (!live || reduced) return;
    let raf = 0;
    // real elapsed time, so a throttled frame rate never slows the story down
    const origin = performance.now() - tRef.current * 1000;
    const tick = (now: number) => {
      const v = ((now - origin) / 1000) % LOOP;
      tRef.current = v;
      setT(v);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, reduced]);

  const time = reduced ? BLOCK + 1 : t;

  /* transpose for phones: the network reads top to bottom */
  const P = (p: Pt): Pt => (vertical ? [p[1] * 1.05 - 40, p[0] * 0.86 + 20] : p);
  const W = vertical ? 440 : 1200;
  const H = vertical ? 1070 : 470;
  const nw = vertical ? 112 : 150;
  const nh = vertical ? 42 : 48;

  const blocked = time >= BLOCK;
  const attacking = time >= T0;
  const alert = win(time, T0 + 0.4, T0 + 3.2);
  const thinking = win(time, T0 + 1.2, T0 + 3.8);
  const policy = win(time, T0 + 3.8, T0 + 4.6);
  const elapsed = Math.min(6.9, Math.max(0, time - T0));
  const fade = time > LOOP - 0.8 ? (LOOP - time) / 0.8 : 1;
  const active = steps.reduce((a, s, i) => (time >= s.at ? i : a), -1);

  /* paths */
  const pClient1 = [N.c1, N.rtr, N.prx, N.api, N.db].map(P);
  const pClient2 = [N.c2, N.rtr, N.prx, N.auth].map(P);
  const pAtk = [N.atk, N.rtr, N.prx].map(P);
  const pAlert = [N.sen, N.agent].map(P);
  const pCmd = [N.agent, [N.agent[0], 445] as Pt, [N.rtr[0], 445] as Pt, N.rtr].map(P);

  /* normal traffic: deterministic streams */
  const normal: { pts: Pt[]; f: number }[] = [];
  for (let i = 0; i < 5; i++) normal.push({ pts: pClient1, f: (time * 0.16 + i / 5) % 1 });
  for (let i = 0; i < 3; i++) normal.push({ pts: pClient2, f: (time * 0.2 + i / 3 + 0.1) % 1 });

  /* attack packets: one every 0.22 s; after the block they die at the router */
  const atkLen1 = Math.hypot(N.rtr[0] - N.atk[0], N.rtr[1] - N.atk[1]);
  const atkLen2 = N.prx[0] - N.rtr[0];
  const atRouter = atkLen1 / (atkLen1 + atkLen2);
  const cutF = atRouter * 0.62; // where the drop is drawn
  const TRAVEL = 1.1;
  const red: { p: Pt; o: number }[] = [];
  if (attacking) {
    for (let s = T0; s < LOOP - 1.2; s += 0.22) {
      const age = time - s;
      if (age < 0) break;
      let f = age / TRAVEL;
      const arrive = s + cutF * TRAVEL;
      let o = 1;
      if (arrive >= BLOCK) {
        if (f >= cutF) {
          o = Math.max(0, 1 - (time - arrive) / 0.35);
          f = cutF - 0.03;
        }
      } else if (f > 1) continue;
      if (o <= 0) continue;
      red.push({ p: along(pAtk, f), o });
    }
  }

  const alertDot = win(time, T0 + 0.4, T0 + 1.2) ? along(pAlert, ease((time - T0 - 0.4) / 0.8)) : null;
  const cmdDot = win(time, T0 + 4.6, BLOCK) ? along(pCmd, (time - T0 - 4.6) / 2.3) : null;
  const thought = thoughts[Math.min(3, Math.floor(Math.max(0, time - T0 - 1.2) / 0.65))];

  const line = (pts: Pt[]) => pts.map((p) => p.join(",")).join(" ");

  const node = (k: keyof typeof N, label: string, sub: string, tone: "base" | "atk" | "sensor" | "agent" | "router") => {
    const [x, y] = P(N[k]);
    const stroke =
      tone === "atk"
        ? attacking && !blocked
          ? "#e05252"
          : "rgba(224,82,82,0.45)"
        : tone === "sensor"
          ? alert
            ? "#e05252"
            : "#3c4047"
          : tone === "agent"
            ? "#5b7cfa"
            : tone === "router"
              ? blocked
                ? "#4ba57e"
                : "#3c4047"
              : "#2c2f35";
    return (
      <g key={k}>
        {tone === "agent" && thinking && (
          <rect
            x={x - nw / 2 - 7}
            y={y - nh / 2 - 7}
            width={nw + 14}
            height={nh + 14}
            rx={10}
            fill="none"
            stroke="#5b7cfa"
            strokeOpacity={0.5}
            strokeDasharray="4 6"
            strokeDashoffset={-time * 30}
          />
        )}
        <rect x={x - nw / 2} y={y - nh / 2} width={nw} height={nh} rx={6} fill={tone === "agent" ? "#141a33" : "#131417"} stroke={stroke} strokeWidth={1.2} />
        <text x={x} y={y - 3} textAnchor="middle" className="fill-fg font-mono" fontSize={vertical ? 13 : 15}>
          {label}
        </text>
        <text x={x} y={y + 15} textAnchor="middle" className="fill-subtle font-mono" fontSize={vertical ? 10.5 : 12}>
          {sub}
        </text>
      </g>
    );
  };

  const rtr = P(N.rtr);
  const agent = P(N.agent);
  const atkEdge = along(pAtk, cutF);

  return (
    <div ref={ref}>
      <div className="relative border border-border bg-[#0e0f12]">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5 font-mono text-[11px] tracking-wide text-subtle uppercase">
          <span>live map · lab network</span>
          <span className="tabular-nums">
            {attacking ? (
              <>
                T+<span className={blocked ? "text-ok" : "text-fg"}>{elapsed.toFixed(1)}s</span>
              </>
            ) : (
              <span className="text-subtle">normal traffic</span>
            )}
          </span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label="Animated network map: an attacker is detected by the sensor, investigated by the Aegis agent, and blocked at the router.">
          <g opacity={fade}>
            {/* zones */}
            {zones.map((z, i) => {
              const a = vertical ? P([z.from, 0])[1] : z.from;
              return (
                <g key={z.label}>
                  {i > 0 &&
                    (vertical ? (
                      <line x1={0} x2={W} y1={a} y2={a} stroke="#24262b" strokeDasharray="2 6" />
                    ) : (
                      <line x1={a} x2={a} y1={0} y2={H} stroke="#24262b" strokeDasharray="2 6" />
                    ))}
                  <text
                    x={vertical ? 14 : a + 16}
                    y={vertical ? a + 22 : 30}
                    className="fill-subtle font-mono"
                    fontSize={vertical ? 10.5 : 12.5}
                    letterSpacing={1.5}
                  >
                    {z.label.toUpperCase()}
                  </text>
                </g>
              );
            })}

            {/* links */}
            <g stroke="#2c2f35" strokeWidth={1.2} fill="none">
              <polyline points={line([N.c1, N.rtr].map(P))} />
              <polyline points={line([N.c2, N.rtr].map(P))} />
              <polyline points={line([N.atk, N.rtr].map(P))} stroke={blocked ? "rgba(224,82,82,0.25)" : "#3a2a2d"} />
              <polyline points={line([N.rtr, N.prx].map(P))} />
              <polyline points={line([N.prx, N.auth].map(P))} />
              <polyline points={line([N.prx, N.api].map(P))} />
              <polyline points={line([N.api, N.db].map(P))} />
              {/* mirror tap */}
              <polyline points={line([TAP, [TAP[0], N.sen[1]] as Pt, N.sen].map(P))} strokeDasharray="3 5" stroke={alert ? "#e05252" : "#2c2f35"} />
              {/* sensor → agent, agent → router */}
              <polyline points={line(pAlert)} strokeDasharray="3 5" stroke={alert ? "#5b7cfa" : "#2c2f35"} />
              <polyline points={line(pCmd)} strokeDasharray="3 5" stroke={cmdDot || blocked ? "#5b7cfa" : "#2c2f35"} strokeOpacity={blocked ? 0.5 : 1} />
            </g>

            {/* investigation beams */}
            {thinking &&
              [N.prx, N.api, N.sen].map((n, i) => (
                <line
                  key={i}
                  x1={agent[0]}
                  y1={agent[1]}
                  x2={P(n)[0]}
                  y2={P(n)[1]}
                  stroke="#5b7cfa"
                  strokeOpacity={0.35}
                  strokeDasharray="2 7"
                  strokeDashoffset={-time * 40}
                />
              ))}

            {/* normal packets */}
            {normal.map((n, i) => {
              const [x, y] = along(n.pts, n.f);
              return <circle key={i} cx={x} cy={y} r={3.5} fill="#c5c8cd" opacity={0.7} />;
            })}

            {/* attack packets */}
            {red.map((r, i) => (
              <circle key={i} cx={r.p[0]} cy={r.p[1]} r={4} fill="#e05252" opacity={r.o} />
            ))}

            {alertDot && <circle cx={alertDot[0]} cy={alertDot[1]} r={5} fill="#e05252" />}
            {cmdDot && <circle cx={cmdDot[0]} cy={cmdDot[1]} r={5} fill="#5b7cfa" />}

            {/* nodes */}
            {node("c1", "10.10.0.5", "client", "base")}
            {node("c2", "10.10.0.22", "client", "base")}
            {node("atk", "203.0.113.47", blocked ? "dropped" : attacking ? "sweeping" : "idle", "atk")}
            {node("rtr", "edge-rtr-01", blocked ? "drop rule live" : "router", "router")}
            {node("prx", "edge-proxy", "public edge", "base")}
            {node("sen", "sensor", alert ? "alert raised" : "mirror0", "sensor")}
            {node("auth", "auth-svc", "sign-in", "base")}
            {node("api", "records-api", "app", "base")}
            {node("agent", "aegis agent", thinking ? "investigating" : policy ? "policy check" : blocked ? "done · 6.9 s" : "watching", "agent")}
            {node("db", "records-db", "protected", "base")}

            {/* agent thought bubble */}
            {thinking && (
              <text
                x={vertical ? W - 8 : agent[0] + nw / 2 + 14}
                y={vertical ? agent[1] + nh / 2 + 24 : agent[1] + 5}
                textAnchor={vertical ? "end" : "start"}
                className="fill-brand-light font-serif italic"
                fontSize={vertical ? 17 : 18}
              >
                {thought}
              </text>
            )}
            {policy && (
              <text
                x={vertical ? W - 8 : agent[0]}
                y={agent[1] + nh / 2 + 22}
                textAnchor={vertical ? "end" : "middle"}
                className="fill-ok font-mono"
                fontSize={11}
              >
                ✓ not protected · ✓ external · ✓ confident
              </text>
            )}

            {/* the cut */}
            {blocked && (
              <g>
                <circle cx={atkEdge[0]} cy={atkEdge[1]} r={13} fill="#0e0f12" stroke="#e05252" strokeWidth={1.4} />
                <path
                  d={`M${atkEdge[0] - 5} ${atkEdge[1] - 5} L${atkEdge[0] + 5} ${atkEdge[1] + 5} M${atkEdge[0] + 5} ${atkEdge[1] - 5} L${atkEdge[0] - 5} ${atkEdge[1] + 5}`}
                  stroke="#e05252"
                  strokeWidth={1.8}
                />
                <text
                  x={vertical ? rtr[0] + nw / 2 + 10 : rtr[0]}
                  y={vertical ? rtr[1] + 4 : rtr[1] - nh / 2 - 16}
                  textAnchor={vertical ? "start" : "middle"}
                  className="fill-ok font-mono"
                  fontSize={11}
                >
                  {vertical ? "drop 203.0.113.47" : "drop src 203.0.113.47 · ttl 30m"}
                </text>
              </g>
            )}
          </g>
        </svg>
      </div>

      {/* narration */}
      <ol className="mt-px grid gap-px bg-border sm:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s.title} className={cn("bg-bg px-4 py-4 transition-colors duration-500", i === active ? "bg-surface" : "")}>
            <p className={cn("font-mono text-[11px] tabular-nums transition-colors", i <= active ? "text-brand-light" : "text-subtle")}>
              T+{(s.at - T0).toFixed(1)}s
            </p>
            <p className={cn("mt-2 text-[14px] leading-snug transition-colors duration-500", i === active ? "text-fg" : i < active ? "text-muted" : "text-subtle")}>
              {s.title}
            </p>
            <p className={cn("mt-1 text-[12.5px] leading-snug text-subtle transition-opacity duration-500", i === active ? "opacity-100" : "opacity-0 max-sm:hidden")}>
              {s.body}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
