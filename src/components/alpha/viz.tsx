"use client";

/**
 * Small hand-built SVG figures for the console. No chart library:
 * each one draws exactly what it needs and animates with CSS once.
 */
import { useState } from "react";
import { palette } from "@/lib/palette";
import { cn } from "@/lib/utils";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/* ---------------- sparkline ---------------- */

export function Spark({ data, color = palette.muted, w = 160, h = 36, area = true }: { data: number[]; color?: string; w?: number; h?: number; area?: boolean }) {
  const max = Math.max(1, ...data);
  const pts = data.map((v, i) => [(i / Math.max(1, data.length - 1)) * w, h - 3 - (v / max) * (h - 6)] as const);
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full overflow-visible" preserveAspectRatio="none" aria-hidden>
      {area && <polygon points={`0,${h} ${line} ${w},${h}`} fill={color} opacity="0.08" />}
      <polyline points={line} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={color} />
    </svg>
  );
}

/* ---------------- radial 24-hour clock, stacked by severity ---------------- */

type HourRow = { hour: string; low: number; medium: number; high: number };

export function RadialClock({ data, colors }: { data: HourRow[]; colors: { low: string; medium: string; high: string } }) {
  const [hover, setHover] = useState<number | null>(null);
  const S = 300, C = S / 2, R0 = 64, L = 78;
  const totals = data.map((d) => d.low + d.medium + d.high);
  const max = Math.max(...totals);
  const sum = totals.reduce((a, b) => a + b, 0);
  const peak = totals.indexOf(max);
  const step = (Math.PI * 2) / data.length;
  const arc = (i: number, r1: number, r2: number) => {
    const a1 = i * step - Math.PI / 2 + step * 0.14;
    const a2 = (i + 1) * step - Math.PI / 2 - step * 0.14;
    const p = (r: number, a: number) => `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
    return `M${p(r1, a1)} L${p(r2, a1)} A${r2} ${r2} 0 0 1 ${p(r2, a2)} L${p(r1, a2)} A${r1} ${r1} 0 0 0 ${p(r1, a1)}Z`;
  };
  const shown = hover ?? peak;
  const d = data[shown];
  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <svg viewBox={`0 0 ${S} ${S}`} className="block h-auto w-full" role="img" aria-label={`Alerts per hour over 24 hours, ${sum} in total. Peak at ${data[peak].hour}.`} onMouseLeave={() => setHover(null)}>
        <circle cx={C} cy={C} r={R0 + L} fill="none" stroke={palette.line} strokeDasharray="1 5" />
        <circle cx={C} cy={C} r={R0 + L / 2} fill="none" stroke={palette.line} strokeDasharray="1 5" />
        <circle cx={C} cy={C} r={R0 - 6} fill="none" stroke={palette.line} />
        {data.map((row, i) => {
          const k = L / max;
          const r1 = R0, r2 = r1 + row.low * k, r3 = r2 + row.medium * k, r4 = r3 + row.high * k;
          const dim = hover !== null && hover !== i;
          return (
            <g key={row.hour} opacity={dim ? 0.3 : 1} className="pop transition-opacity duration-200" style={{ ...delay(i * 18), transformBox: "view-box", transformOrigin: `${C}px ${C}px` }} onMouseEnter={() => setHover(i)}>
              <path d={arc(i, R0 - 4, R0 + L + 4)} fill="transparent" />
              {row.low > 0 && <path d={arc(i, r1, r2)} fill={colors.low} />}
              {row.medium > 0 && <path d={arc(i, r2 + 0.8, r3)} fill={colors.medium} />}
              {row.high > 0 && <path d={arc(i, r3 + 0.8, r4)} fill={colors.high} />}
            </g>
          );
        })}
        {[0, 6, 12, 18].map((i) => {
          const a = i * step - Math.PI / 2;
          return (
            <text key={i} x={C + (R0 + L + 16) * Math.cos(a)} y={C + (R0 + L + 16) * Math.sin(a) + 3.5} textAnchor="middle" fontSize="11" fill={palette.subtle} style={{ fontFamily: "var(--font-mono)" }}>
              {data[i].hour.slice(0, 2)}
            </text>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-[11.5px] text-subtle">{hover === null ? `peak · ${d.hour}` : d.hour}</span>
        <span className="text-[30px] leading-tight font-bold tracking-[-0.04em] num">{d.low + d.medium + d.high}</span>
        <span className="font-mono text-[11.5px] num">
          <span style={{ color: colors.high }}>{d.high}</span>
          <span className="text-faint"> · </span>
          <span style={{ color: colors.medium }}>{d.medium}</span>
          <span className="text-faint"> · </span>
          <span style={{ color: colors.low }}>{d.low}</span>
        </span>
      </div>
    </div>
  );
}

/* ---------------- waffle: one square per item ---------------- */

export function Waffle({ items, cols = 10, size = 22, gap = 4 }: { items: { color: string; title?: string; hatch?: boolean }[]; cols?: number; size?: number; gap?: number }) {
  return (
    <div className="grid w-fit" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap }}>
      {items.map((it, i) => (
        <span
          key={i}
          title={it.title}
          className={cn("pop rounded-[3px]", it.hatch && "hatch")}
          style={{ width: size, height: size, background: it.hatch ? undefined : it.color, boxShadow: it.hatch ? `inset 0 0 0 1px ${palette.lineStrong}` : undefined, ...delay(i * 25) }}
        />
      ))}
    </div>
  );
}

/* ---------------- funnel: each stage keeps a share of the one before ---------------- */

export function Funnel({ steps }: { steps: { label: string; value: number; color?: string; note?: string }[] }) {
  const max = steps[0]?.value || 1;
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => {
        const prev = i > 0 ? steps[i - 1].value : null;
        return (
          <li key={s.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[150px_minmax(0,1fr)_64px]">
            <span className="text-[13px] text-muted sm:order-none">{s.label}</span>
            <span className="text-right font-mono text-[12px] text-subtle sm:order-3 num">{prev !== null ? `${Math.min(100, Math.round((s.value / Math.max(1, prev)) * 100))}%` : ""}</span>
            <span className="col-span-2 flex h-8 items-center sm:order-2 sm:col-span-1">
              <span className="grow-x flex h-full items-center rounded-[4px] px-2.5" style={{ width: `${Math.max(8, (s.value / max) * 100)}%`, background: s.color ?? palette.raise, ...delay(i * 120) }}>
                <span className={cn("text-[13px] font-semibold num", s.color && s.color !== palette.raise ? "text-bg" : "text-fg")}>{s.value}</span>
              </span>
              {s.note && <span className="ml-3 truncate text-[11.5px] text-subtle">{s.note}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------- ranked horizontal bars ---------------- */

export function Bars({ rows, mono = false }: { rows: { label: string; value: number; color?: string; sub?: string; display?: string }[]; mono?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3.5">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[12.5px]">
            <span className={cn("min-w-0 truncate", mono ? "font-mono text-[11.5px] text-muted" : "text-muted")}>
              {r.label}
              {r.sub && <span className="ml-2 font-mono text-[11.5px] text-faint">{r.sub}</span>}
            </span>
            <span className="font-medium text-fg num">{r.display ?? r.value.toLocaleString("en-US")}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-raise">
            <div className="grow-x h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: r.color ?? palette.muted, ...delay(i * 80) }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------------- 100% split bar ---------------- */

export function SplitBar({ parts, height = 10 }: { parts: { label: string; value: number; color: string }[]; height?: number }) {
  const total = parts.reduce((t, p) => t + p.value, 0) || 1;
  return (
    <div className="flex gap-[3px] overflow-hidden rounded-full" style={{ height }} role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join(", ")}>
      {parts.map((p, i) =>
        p.value > 0 ? <span key={p.label} title={`${p.label}: ${p.value}`} className="grow-x h-full rounded-[2px]" style={{ width: `${(p.value / total) * 100}%`, background: p.color, ...delay(i * 120) }} /> : null,
      )}
    </div>
  );
}

/* ---------------- countdown ring ---------------- */

export function Ring({ pct, size = 44, stroke = 3, color = palette.fg, children }: { pct: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={palette.raise} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, Math.min(1, pct)))}
          className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      {children}
    </span>
  );
}

/* ---------------- dumbbell: requested → enforced, on a seconds scale ---------------- */

export function Dumbbell({ rows, max = 16 }: { rows: { label: string; sub?: string; a: number; b: number }[]; max?: number }) {
  const ticks = [0, 4, 8, 12, 16].filter((t) => t <= max);
  const x = (v: number) => `${(v / max) * 100}%`;
  return (
    <div>
      <ul className="divide-y divide-line">
        {rows.map((r, i) => (
          <li key={r.label} className="grid grid-cols-[minmax(0,132px)_minmax(0,1fr)_44px] items-center gap-4 py-3">
            <span className="min-w-0">
              <span className="block truncate font-mono text-[13px] text-fg">{r.label}</span>
              {r.sub && <span className="block truncate text-[12px] text-subtle">{r.sub}</span>}
            </span>
            <span className="relative h-6">
              {ticks.map((t) => (
                <span key={t} className="absolute inset-y-0 w-px bg-line/60" style={{ left: x(t) }} />
              ))}
              <span className="grow-x absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[linear-gradient(90deg,var(--color-muted),var(--color-ok))]" style={{ left: x(r.a), width: `${((r.b - r.a) / max) * 100}%`, ...delay(300 + i * 90) }} />
              <span className="pop absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-fg bg-surface" style={{ left: x(r.a), ...delay(i * 90) }} title={`Requested ${r.a} s`} />
              <span className="pop absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ok ring-4 ring-ok/15" style={{ left: x(r.b), ...delay(400 + i * 90) }} title={`Enforced ${r.b} s`} />
            </span>
            <span className="text-right text-[15px] font-semibold tracking-[-0.02em] num">{r.b.toFixed(1)}s</span>
          </li>
        ))}
      </ul>
      <div className="mt-1 grid grid-cols-[minmax(0,132px)_minmax(0,1fr)_44px] gap-4">
        <span />
        <span className="relative h-5">
          {ticks.map((t) => (
            <span key={t} className="absolute top-1.5 -translate-x-1/2 font-mono text-[11.5px] text-subtle" style={{ left: x(t) }}>
              {t}s
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

/* ---------------- slope chart: two runs, three outcomes ---------------- */

export function Slope({ left, right, labels, rows, total }: { left: string; right: string; labels?: [string, string]; rows: { label: string; a: number; b: number; color: string }[]; total: number }) {
  const W = 420, H = 220, pad = 26, x1 = 92, x2 = W - 92;
  const y = (v: number) => H - pad - (v / total) * (H - pad * 2);
  // keep labels at least 17px apart
  const spread = (vals: number[]) => {
    const order = vals.map((v, i) => ({ i, y: y(v) })).sort((p, q) => p.y - q.y);
    for (let k = 1; k < order.length; k++) order[k].y = Math.max(order[k].y, order[k - 1].y + 17);
    const out: number[] = [];
    order.forEach((o) => (out[o.i] = o.y));
    return out;
  };
  const la = spread(rows.map((r) => r.a));
  const lb = spread(rows.map((r) => r.b));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={rows.map((r) => `${r.label}: ${r.a} to ${r.b}`).join(", ")}>
      <line x1={x1} x2={x1} y1={pad - 8} y2={H - pad + 4} stroke={palette.line} />
      <line x1={x2} x2={x2} y1={pad - 8} y2={H - pad + 4} stroke={palette.line} />
      <text x={x1} y={H - 4} textAnchor="middle" fontSize="11" fill={palette.muted}>{left}</text>
      <text x={x2} y={H - 4} textAnchor="middle" fontSize="11" fill={palette.muted}>{right}</text>
      {labels && (
        <>
          <text x={x1} y={10} textAnchor="middle" fontSize="9.5" fill={palette.faint} style={{ fontFamily: "var(--font-mono)" }}>{labels[0]}</text>
          <text x={x2} y={10} textAnchor="middle" fontSize="9.5" fill={palette.faint} style={{ fontFamily: "var(--font-mono)" }}>{labels[1]}</text>
        </>
      )}
      {rows.map((r, i) => (
        <g key={r.label}>
          <line x1={x1} y1={y(r.a)} x2={x2} y2={y(r.b)} stroke={r.color} strokeWidth="2" pathLength={1} className="draw" style={delay(200 + i * 150)} />
          <circle cx={x1} cy={y(r.a)} r="4" fill={palette.surface} stroke={r.color} strokeWidth="2" />
          <circle cx={x2} cy={y(r.b)} r="4.5" fill={r.color} className="pop" style={{ ...delay(900 + i * 150), transformOrigin: `${x2}px ${y(r.b)}px` }} />
          <text x={x1 - 12} y={la[i] + 4} textAnchor="end" fontSize="13" fontWeight="600" fill={palette.muted}>{r.a}</text>
          <text x={x2 + 12} y={lb[i] + 4} fontSize="13" fontWeight="700" fill={r.color}>
            {r.b} <tspan fontSize="11.5" fontWeight="400" fill={palette.subtle}>{r.label}</tspan>
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ---------------- Flow: a tapering Sankey-style funnel ---------------- */

/**
 * Columns sized by count, joined by bands that narrow as alerts drop out.
 * What leaves at each step peels away below as a faint hatched band.
 */
export function Flow({ steps, span = 148, id = "flow" }: { steps: { label: string; value: number; color?: string }[]; span?: number; id?: string }) {
  const W = 520, top = 40, colW = 16, H = top + span + 68;
  const max = Math.max(1, steps[0]?.value ?? 1);
  const gap = (W - colW) / Math.max(1, steps.length - 1);
  const x = (i: number) => i * gap;
  const h = (v: number) => Math.max(4, (v / max) * span);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img" aria-label={steps.map((s) => `${s.label} ${s.value}`).join(", ")}>
      <defs>
        <linearGradient id={`${id}-band`} x1="0" x2="1">
          <stop offset="0" stopColor={palette.bone} stopOpacity="0.2" />
          <stop offset="1" stopColor={palette.bone} stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={`${id}-lost`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={palette.bone} stopOpacity="0.12" />
          <stop offset="1" stopColor={palette.bone} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-ok`} x1="0" x2="1">
          <stop offset="0" stopColor={palette.bone} stopOpacity="0.14" />
          <stop offset="1" stopColor={palette.ok} stopOpacity="0.45" />
        </linearGradient>
      </defs>

      {steps.slice(0, -1).map((s, i) => {
        const n = steps[i + 1];
        const x1 = x(i) + colW, x2 = x(i + 1), m = (x1 + x2) / 2;
        const hk = Math.min(h(n.value), h(s.value));
        const keep = `M${x1} ${top} C${m} ${top} ${m} ${top} ${x2} ${top} L${x2} ${top + hk} C${m} ${top + hk} ${m} ${top + hk} ${x1} ${top + hk}Z`;
        const lostH = h(s.value) - hk;
        const lost = lostH > 0.5 ? `M${x1} ${top + hk} C${x1 + 40} ${top + hk} ${x1 + 46} ${top + span + 10} ${x1 + 70} ${top + span + 26} L${x1 + 46} ${top + span + 26} C${x1 + 30} ${top + span + 10} ${x1 + 18} ${top + hk + lostH} ${x1} ${top + hk + lostH}Z` : "";
        const last = i === steps.length - 2;
        return (
          <g key={s.label} className="animate-fade-up" style={{ animationDelay: `${120 + i * 140}ms` }}>
            <path d={keep} fill={last && n.color ? `url(#${id}-ok)` : `url(#${id}-band)`} />
            {lost && <path d={lost} fill={`url(#${id}-lost)`} />}
            {lost && (
              <text x={x1 + 58} y={top + span + 40} textAnchor="middle" fontSize="12" fill={palette.subtle} style={{ fontFamily: "var(--font-mono)" }}>
                −{s.value - n.value}
              </text>
            )}
          </g>
        );
      })}

      {steps.map((s, i) => {
        const anchor = i === 0 ? "start" : i === steps.length - 1 ? "end" : "middle";
        const tx = i === 0 ? x(i) : i === steps.length - 1 ? x(i) + colW : x(i) + colW / 2;
        return (
          <g key={s.label}>
            <rect x={x(i)} y={top} width={colW} height={h(s.value)} rx="3" fill={s.color ?? palette.fg} className="grow-y" style={{ ...delay(i * 140), transformBox: "fill-box", transformOrigin: "top" }} />
            <text x={tx} y={top - 12} textAnchor={anchor} fontSize="28" fontWeight="700" fill={s.color ?? palette.fg} letterSpacing="-0.8">
              {s.value}
            </text>
            <text x={tx} y={H - 2} textAnchor={anchor} fontSize="13.5" fill={palette.muted}>
              {s.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------------- Treemap: share of the whole as nested rectangles ---------------- */

type TreeItem = { label: string; sub?: string; value: number };

/**
 * The leading item as one large tile (width = its share, kept between 38 % and 62 %),
 * the rest as rows beside it, each as tall as its share. Every label stays readable.
 */
export function Treemap({ items, height = 268 }: { items: TreeItem[]; height?: number }) {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((t, i) => t + i.value, 0) || 1;
  const [lead, ...rest] = sorted;
  if (!lead) return null;
  const restTotal = rest.reduce((t, i) => t + i.value, 0) || 1;
  const leadW = rest.length ? Math.min(62, Math.max(38, (lead.value / total) * 100)) : 100;
  const pct = (v: number) => `${Math.round((v / total) * 100)}%`;
  return (
    <div className="flex w-full gap-1.5" style={{ height }} role="img" aria-label={sorted.map((i) => `${i.label} ${i.value}`).join(", ")}>
      <div title={`${lead.label} · ${lead.value}`} className="pop flex flex-col justify-between rounded-[10px] bg-fg p-4 text-bg" style={{ width: `${leadW}%` }}>
        <span>
          <span className="block text-[15px] leading-tight font-semibold">{lead.label}</span>
          {lead.sub && <span className="mt-0.5 block font-mono text-[11.5px] text-bg/60">{lead.sub}</span>}
        </span>
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-[56px] leading-none font-bold tracking-[-0.05em] num">{lead.value}</span>
          <span className="font-mono text-[12px] text-bg/60 num">{pct(lead.value)}</span>
        </span>
      </div>
      {rest.length > 0 && (
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {rest.map((r, i) => (
            <div
              key={r.label}
              title={`${r.label} · ${r.sub ?? ""} · ${r.value}`}
              className="pop flex min-h-0 items-center justify-between gap-3 overflow-hidden rounded-[8px] border border-line bg-raise px-3 transition-[filter] hover:brightness-125"
              style={{ flex: r.value / restTotal, ...delay(90 + i * 70) }}
            >
              <span className="min-w-0">
                <span className="block truncate text-[13px] leading-tight text-fg">{r.label}</span>
                {r.sub && <span className="block truncate font-mono text-[11.5px] text-subtle">{r.sub}</span>}
              </span>
              <span className="shrink-0 text-[20px] leading-none font-bold tracking-[-0.03em] num">{r.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- Dots: one square per item, for the number tiles ---------------- */

export function Dots({ items, size = 9 }: { items: string[]; size?: number }) {
  return (
    <span className="flex flex-wrap gap-[3px]" aria-hidden>
      {items.map((c, i) => (
        <span key={i} className="pop rounded-[2px]" style={{ width: size, height: size, background: c, ...delay(i * 25) }} />
      ))}
    </span>
  );
}
