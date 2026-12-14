"use client";

import { useState, useSyncExternalStore } from "react";
import { Bot, Database, Eye, EyeOff, Globe, KeyRound, Laptop, Network as NetworkIcon, ScrollText, Server, type LucideIcon } from "lucide-react";
import { Kpi, KpiStrip, Legend, PageTitle, Stat, Widget } from "@/components/alpha/ui";
import { Dots, Spark } from "@/components/alpha/viz";
import { assets, declaredLinks, ruleInfo, undeclaredLinks, zones, type Asset, type Attacker, type Link, type Zone } from "@/data/alpha";
import { ago, useAlpha } from "@/hooks/use-alpha";
import { palette } from "@/lib/palette";
import { cn } from "@/lib/utils";

/* Brighter = more critical. Colour stays reserved for threats. */
const critColor: Record<Asset["criticality"], string> = {
  low: palette.faint,
  medium: palette.subtle,
  high: palette.muted,
  critical: palette.bone,
};

const assetIcon: Record<string, LucideIcon> = {
  "test-client": Laptop,
  "edge-proxy": NetworkIcon,
  "auth-svc": KeyRound,
  "records-api": Server,
  "agent-runner": Bot,
  "records-db": Database,
  "audit-log": ScrollText,
};

const rmQuery = "(prefers-reduced-motion: reduce)";
function subscribeRM(cb: () => void) {
  const m = window.matchMedia(rmQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
function useReducedMotion() {
  return useSyncExternalStore(subscribeRM, () => window.matchMedia(rmQuery).matches, () => true);
}

/* ---------------- page ---------------- */

export function NetworkView() {
  const s = useAlpha();
  const [selected, setSelected] = useState<string | null>(null);
  const external = s.blocks.filter((b) => !assets.some((a) => a.ip === b.ip)).map((b) => b.ip);

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <PageTitle title="Network" description="The lab topology, what is allowed to talk, what actually talked, and who is attacking." />

      <KpiStrip>
        <Kpi label="Machines" value={assets.length} hint={`in ${zones.length} zones`} figure={<Dots items={assets.map((a) => critColor[a.criticality])} size={12} />} />
        <Kpi label="Declared links" value={declaredLinks.length} hint="paths you said should exist" figure={<Dots items={declaredLinks.map(() => palette.muted)} size={12} />} />
        <Kpi label="Undeclared links" value={undeclaredLinks.length} tone={undeclaredLinks.length ? "bad" : "ok"} hint="seen on the wire, never declared" figure={<Dots items={undeclaredLinks.map(() => palette.threat)} size={12} />} />
        <Kpi label="Attackers blocked" value={s.attackers.filter((a) => a.status === "blocked").length} hint={`of ${s.attackers.length} known sources`} figure={<Dots items={s.attackers.map((a) => (a.status === "blocked" ? palette.threat : a.status === "pending" ? palette.wait : palette.raise))} size={12} />} />
      </KpiStrip>

      <Widget title="Network map" hint="Four zones joined by one router. Moving dots are traffic. Select a machine to trace its connections." bodyClassName="pt-4">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
          <div className="rounded-[10px] border border-line bg-bg p-2 sm:p-3">
            <div className="hidden md:block">
              <MapSvg orientation="h" blocked={external} selected={selected} onSelect={setSelected} />
            </div>
            <div className="md:hidden">
              <MapSvg orientation="v" blocked={external} selected={selected} onSelect={setSelected} />
            </div>
          </div>
          <NodeInfo id={selected} onClear={() => setSelected(null)} />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3">
          <Legend className="grid-flow-col" items={(Object.keys(critColor) as Asset["criticality"][]).map((k) => ({ label: k[0].toUpperCase() + k.slice(1), color: critColor[k] }))} />
          <span className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted">
            <span className="flex items-center gap-2 whitespace-nowrap">
              <svg width="24" height="6" aria-hidden>
                <line x1="1" y1="3" x2="23" y2="3" stroke={palette.lineStrong} strokeWidth="2" strokeLinecap="round" />
              </svg>
              Declared
            </span>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <svg width="24" height="6" aria-hidden>
                <line x1="1" y1="3" x2="23" y2="3" stroke={palette.threat} strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
              </svg>
              Undeclared (REL-001)
            </span>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <Eye className="size-3.5 text-fg" />
              Watched by sensor
            </span>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <EyeOff className="size-3.5 text-faint" />
              Blind spot
            </span>
          </span>
        </div>
      </Widget>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-12">
        <ConnectionMatrix selected={selected} onSelect={setSelected} />
        <ZoneCoverage />
      </div>

      <AttackersTable attackers={s.attackers} now={s.now} />
    </div>
  );
}

/* ---------------- connection matrix: declared vs observed ---------------- */

function ConnectionMatrix({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const ids = assets.map((a) => a.id);
  const cell = (from: string, to: string) => {
    if (undeclaredLinks.some((l) => l[0] === from && l[1] === to)) return "undeclared" as const;
    if (declaredLinks.some((l) => l[0] === from && l[1] === to)) return "declared" as const;
    return null;
  };
  const port = (from: string, to: string) => [...declaredLinks, ...undeclaredLinks].find((l) => l[0] === from && l[1] === to)?.[3];
  return (
    <Widget title="Who may talk to whom" hint="Rows connect to columns. Grey is declared; red was seen but never declared." className="xl:col-span-8">
      <div className="overflow-x-auto" data-lenis-prevent>
        <table className="w-full min-w-[680px] table-fixed border-separate border-spacing-[3px] text-[12px]">
          <thead>
            <tr>
              <th className="w-[128px]" />
              {ids.map((id) => (
                <th key={id} className={cn("h-24 align-bottom font-mono font-normal", selected === id ? "text-fg" : "text-subtle")}>
                  <span className="inline-block origin-bottom-left translate-x-1/2 -rotate-45 whitespace-nowrap">{id}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ids.map((from) => (
              <tr key={from}>
                <th scope="row" className={cn("pr-2 text-right font-mono font-normal whitespace-nowrap", selected === from ? "text-fg" : "text-subtle")}>
                  <button onClick={() => onSelect(selected === from ? null : from)} className="hover:text-fg">
                    {from}
                  </button>
                </th>
                {ids.map((to) => {
                  const c = cell(from, to);
                  const same = from === to;
                  const dim = selected !== null && selected !== from && selected !== to;
                  return (
                    <td
                      key={to}
                      title={c ? `${from} → ${to} :${port(from, to)} · ${c}` : undefined}
                      className={cn("h-9 rounded-[4px] text-center font-mono transition-opacity duration-300", dim && "opacity-25")}
                      style={{
                        background: same ? "transparent" : c === "declared" ? palette.raise : c === "undeclared" ? "rgb(229 72 77 / 0.16)" : palette.surface2,
                        boxShadow: c === "undeclared" ? `inset 0 0 0 1px ${palette.threat}` : undefined,
                        color: c === "undeclared" ? palette.threat : palette.muted,
                      }}
                    >
                      {same ? <span className="text-faint">·</span> : c ? `:${port(from, to)}` : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Widget>
  );
}

/* ---------------- what the sensor can and cannot see ---------------- */

function ZoneCoverage() {
  const s = useAlpha();
  return (
    <Widget title="Zones" hint="Machines, alerts and sensor coverage per zone" className="xl:col-span-4">
      <ul className="divide-y divide-line">
        {zones.map((z) => {
          const members = assets.filter((a) => a.zone === z.id);
          const alerts = s.alerts.filter((al) => al.asset_ids.some((id) => members.some((m) => m.id === id))).length;
          return (
            <li key={z.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[14px] font-semibold">
                  {z.label}
                  {z.watched ? <Eye className="size-3.5 text-fg" /> : <EyeOff className="size-3.5 text-faint" />}
                  <span className={cn("font-mono text-[11.5px] font-normal", z.watched ? "text-subtle" : "text-wait")}>{z.watched ? "watched" : "blind spot"}</span>
                </p>
                <p className="mt-0.5 truncate font-mono text-[11.5px] text-faint">{members.map((m) => m.id).join(" · ") || "outsiders"}</p>
              </div>
              <dl className="flex gap-5 text-right">
                <Stat label="machines" value={members.length} />
                <Stat label="alerts" value={alerts} />
              </dl>
            </li>
          );
        })}
      </ul>
    </Widget>
  );
}

/* ---------------- selected node panel ---------------- */

function NodeInfo({ id, onClear }: { id: string | null; onClear: () => void }) {
  const s = useAlpha();
  const asset = assets.find((a) => a.id === id);
  const attacker = s.attackers.find((a) => a.ip === id);

  if (!id || (!asset && !attacker)) {
    return (
      <div className="flex flex-col justify-center rounded-[10px] border border-line p-5 text-[14px] text-muted">
        <p className="font-semibold text-fg">Select a machine</p>
        <p className="mt-1 leading-relaxed">Click any node on the map to see its owner, its allowed connections, and any connection it made that nobody declared.</p>
      </div>
    );
  }

  if (!asset && attacker) {
    return (
      <div className="swap rounded-[10px] border border-threat/40 p-5">
        <Head title={attacker.ip} sub="Outsider" onClear={onClear} />
        <dl className="mt-5 grid grid-cols-2 gap-3">
          <Stat label="Incidents" value={attacker.incidents.length} />
          <Stat label="Times blocked" value={attacker.block_count} />
        </dl>
        <p className="mt-5 text-[13.5px] text-muted">
          Detected by {attacker.rule_ids.map((r) => ruleInfo[r].name).join(", ")}. Currently <span className="text-fg">{attacker.status}</span>.
        </p>
      </div>
    );
  }

  const a = asset!;
  const links = [
    ...declaredLinks.filter((l) => l[0] === a.id || l[1] === a.id).map((l) => ({ l, ok: true })),
    ...undeclaredLinks.filter((l) => l[0] === a.id || l[1] === a.id).map((l) => ({ l, ok: false })),
  ];
  const alerts = s.alerts.filter((x) => x.asset_ids.includes(a.id)).length;
  return (
    <div className="swap rounded-[10px] border border-line p-5" key={a.id}>
      <Head title={a.id} sub={`${zones.find((z) => z.id === a.zone)?.label} zone · ${a.ip}`} onClear={onClear} />
      <dl className="mt-5 grid grid-cols-3 gap-3">
        <Stat label="Owner" value={a.owner} small />
        <Stat label="Criticality" value={a.criticality} small />
        <Stat label="Alerts" value={alerts} />
      </dl>
      <p className="eyebrow mt-6">Connections</p>
      <ul className="mt-2.5 space-y-2">
        {links.map(({ l, ok }) => (
          <li key={l.join()} className="flex items-center gap-2 text-[12px]">
            <span className={cn("size-1.5 shrink-0 rounded-full", ok ? "bg-faint" : "bg-threat")} />
            <span className="truncate font-mono text-muted">
              {l[0] === a.id ? `to ${l[1]}` : `from ${l[0]}`} :{l[3]}
            </span>
            {!ok && <span className="ml-auto shrink-0 text-threat">undeclared</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Head({ title, sub, onClear }: { title: string; sub: string; onClear: () => void }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="truncate font-mono text-[15px] text-fg">{title}</p>
        <p className="text-[12px] text-subtle">{sub}</p>
      </div>
      <button onClick={onClear} className="shrink-0 rounded-full border border-line px-3 py-1 text-[12px] text-muted hover:text-fg">
        Clear
      </button>
    </div>
  );
}

/* ---------------- map ---------------- */

type Node = { id: string; sub: string; zone: Zone; color: string; icon: LucideIcon; blocked?: boolean; x: number; y: number };

function MapSvg({ orientation, blocked, selected, onSelect }: { orientation: "h" | "v"; blocked: string[]; selected: string | null; onSelect: (id: string | null) => void }) {
  const reduced = useReducedMotion();
  const h = orientation === "h";
  const W = h ? 1000 : 340;
  const nodeW = h ? 184 : 155;
  const nodeH = h ? 54 : 52;
  const colW = 232;
  const perRow = 2;
  const maxOutsiders = h ? 3 : 2;

  const perZone = zones.map((z) => {
    const list: Omit<Node, "x" | "y">[] = assets.filter((a) => a.zone === z.id).map((a) => ({ id: a.id, sub: a.ip, zone: a.zone, color: critColor[a.criticality], icon: assetIcon[a.id] ?? Server }));
    if (z.id === "internet") blocked.slice(0, maxOutsiders).forEach((ip) => list.push({ id: ip, sub: "blocked", zone: "internet", color: palette.threat, icon: Globe, blocked: true }));
    return list;
  });

  const laneH = perZone.map((list) => 58 + Math.ceil(list.length / perRow) * 62);
  const laneTop = laneH.map((_, i) => 8 + laneH.slice(0, i).reduce((t, x) => t + x + 12, 0));

  const nodes: Node[] = [];
  perZone.forEach((list, zi) => {
    list.forEach((n, i) => {
      if (h) {
        nodes.push({ ...n, x: 15 + zi * (colW + 14) + colW / 2, y: 108 + i * 70 });
      } else {
        const row = Math.floor(i / perRow);
        const inRow = Math.min(perRow, list.length - row * perRow);
        const total = inRow * nodeW + (inRow - 1) * 10;
        nodes.push({ ...n, x: (W - total) / 2 + nodeW / 2 + (i % perRow) * (nodeW + 10), y: laneTop[zi] + 56 + row * 62 + nodeH / 2 });
      }
    });
  });
  const H = h ? 540 : laneTop[laneTop.length - 1] + laneH[laneH.length - 1] + 8;
  const byId = (id: string) => nodes.find((n) => n.id === id);

  const path = (l: Link) => {
    const a = byId(l[0]);
    const b = byId(l[1]);
    if (!a || !b) return "";
    const same = a.zone === b.zone;
    if (h) {
      if (same) {
        const sx = a.x - nodeW / 2, ex = b.x - nodeW / 2;
        return `M ${sx} ${a.y} C ${sx - 40} ${a.y}, ${ex - 40} ${b.y}, ${ex} ${b.y}`;
      }
      const sx = a.x + nodeW / 2, ex = b.x - nodeW / 2, d = (ex - sx) / 2;
      return `M ${sx} ${a.y} C ${sx + d} ${a.y}, ${ex - d} ${b.y}, ${ex} ${b.y}`;
    }
    if (same) {
      const sy = a.y + nodeH / 2, ey = b.y + nodeH / 2;
      return `M ${a.x} ${sy} C ${a.x} ${sy + 22}, ${b.x} ${ey + 22}, ${b.x} ${ey}`;
    }
    const sy = a.y + nodeH / 2, ey = b.y - nodeH / 2, d = (ey - sy) / 2;
    return `M ${a.x} ${sy} C ${a.x} ${sy + d}, ${b.x} ${ey - d}, ${b.x} ${ey}`;
  };

  const outsiderLinks: Link[] = blocked.slice(0, maxOutsiders).map((ip) => [ip, "edge-proxy", "tcp", 8080]);
  const allLinks = [...declaredLinks, ...undeclaredLinks, ...outsiderLinks];
  const touches = (l: Link) => !selected || l[0] === selected || l[1] === selected;
  const routerX = W / 2;
  const routerY = H - 44;
  const mono = { fontFamily: "var(--font-mono)" };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none" role="img" aria-label="Network map of the lab" onClick={() => onSelect(null)}>
      {zones.map((z, zi) => {
        const x = h ? 15 + zi * (colW + 14) : 6;
        const y = h ? 14 : laneTop[zi];
        const w = h ? colW : W - 12;
        const hh = h ? 400 : laneH[zi];
        const EyeIcon = z.watched ? Eye : EyeOff;
        return (
          <g key={z.id}>
            <rect x={x} y={y} width={w} height={hh} rx="10" fill={palette.surface} stroke={palette.line} strokeDasharray={z.watched ? undefined : "4 5"} />
            <text x={x + 16} y={y + 28} fill={palette.fg} fontSize="14" fontWeight="600">
              {z.label}
            </text>
            <g transform={`translate(${x + w - (z.watched ? 84 : 66)} ${y + 15})`}>
              <EyeIcon x="0" y="2" width="13" height="13" color={z.watched ? palette.fg : palette.faint} strokeWidth={2} />
              <text x="18" y="13" fontSize="11.5" fill={z.watched ? palette.muted : palette.wait} style={mono}>
                {z.watched ? "watched" : "blind"}
              </text>
            </g>
            {h && <UpLink d={`M ${x + w / 2} ${y + hh} C ${x + w / 2} ${routerY - 30}, ${routerX} ${y + hh + 30}, ${routerX} ${routerY - 24}`} watched={z.watched} reduced={reduced} />}
          </g>
        );
      })}

      {h && (
        <g>
          <circle cx={routerX} cy={routerY} r="22" fill={palette.surface2} stroke={palette.lineStrong} />
          <NetworkIcon x={routerX - 9} y={routerY - 9} width="18" height="18" color={palette.fg} strokeWidth={1.8} />
          <text x={routerX + 36} y={routerY + 4} fontSize="12" fill={palette.muted}>
            Router · blocks are enforced here
          </text>
        </g>
      )}

      {[...declaredLinks, ...outsiderLinks].map((l) => {
        const d = path(l);
        const outsider = outsiderLinks.includes(l);
        return (
          <g key={`d-${l.join()}`} opacity={touches(l) ? 1 : 0.1} className="transition-opacity duration-300">
            <path d={d} fill="none" stroke={outsider ? "rgb(229 72 77 / 0.45)" : palette.lineStrong} strokeWidth="1.75" strokeLinecap="round" strokeDasharray={outsider ? "2 5" : undefined} />
            {!reduced && !outsider && (
              <circle r="2.75" fill={palette.bone}>
                <animateMotion dur={`${3 + (l[3] % 5) * 0.4}s`} repeatCount="indefinite" path={d} />
              </circle>
            )}
          </g>
        );
      })}

      {undeclaredLinks.map((l) => {
        const d = path(l);
        return (
          <g key={`u-${l.join()}`} opacity={touches(l) ? 1 : 0.1} className="transition-opacity duration-300">
            <path d={d} fill="none" stroke={palette.threat} strokeWidth="1.75" strokeDasharray="6 5" strokeLinecap="round" className="dash-flow" />
            {!reduced && (
              <circle r="3.25" fill={palette.threat}>
                <animateMotion dur="2.4s" repeatCount="indefinite" path={d} />
              </circle>
            )}
          </g>
        );
      })}

      {nodes.map((n) => {
        const Icon = n.icon;
        const isSel = selected === n.id;
        const linked = allLinks.some((l) => (l[0] === selected && l[1] === n.id) || (l[1] === selected && l[0] === n.id));
        const dim = selected !== null && !isSel && !linked;
        const label = h || n.id.length <= 13 ? n.id : `${n.id.slice(0, 12)}…`;
        return (
          <g
            key={n.id}
            transform={`translate(${n.x - nodeW / 2} ${n.y - nodeH / 2})`}
            className="cursor-pointer outline-none transition-opacity duration-300"
            opacity={dim ? 0.3 : 1}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(isSel ? null : n.id);
            }}
            role="button"
            aria-label={`${n.id}${n.blocked ? ", blocked" : ""}`}
            aria-pressed={isSel}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(isSel ? null : n.id);
              }
            }}
          >
            <rect width={nodeW} height={nodeH} rx="8" fill={n.blocked ? "#1d1213" : palette.surface2} stroke={isSel ? palette.bone : n.blocked ? "rgb(229 72 77 / 0.55)" : palette.lineStrong} strokeWidth={isSel ? 1.5 : 1} />
            <rect x="0" y="10" width="2.5" height={nodeH - 20} rx="1" fill={n.color} />
            <Icon x="14" y={(nodeH - 16) / 2} width="16" height="16" color={n.color} strokeWidth={1.8} />
            <text x={h ? 42 : 40} y={h ? 24 : 23} fontSize={h ? 13 : 12} fill={palette.fg} style={mono}>
              {label}
            </text>
            <text x={h ? 42 : 40} y={h ? 40 : 39} fontSize="11.5" fill={n.blocked ? palette.threat : palette.subtle} style={mono}>
              {n.sub}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function UpLink({ d, watched, reduced }: { d: string; watched: boolean; reduced: boolean }) {
  return (
    <g>
      <path d={d} fill="none" stroke={watched ? palette.faint : palette.line} strokeWidth={watched ? 1.75 : 1.5} strokeDasharray={watched ? undefined : "3 6"} strokeLinecap="round" />
      {watched && !reduced && (
        <circle r="2.5" fill={palette.bone}>
          <animateMotion dur="2.8s" repeatCount="indefinite" path={d} />
        </circle>
      )}
    </g>
  );
}

/* ---------------- attackers ---------------- */

const statusStyle: Record<Attacker["status"], string> = {
  blocked: "text-threat",
  pending: "text-wait",
  watching: "text-subtle",
};

function AttackersTable({ attackers, now }: { attackers: Attacker[]; now: number | null }) {
  return (
    <Widget title="Known attackers" hint="Each repeat block doubles the block length" bodyClassName="p-0 pt-3">
      <table className="w-full table-fixed text-[14px]">
        <thead className="border-y border-line text-left font-mono text-[11.5px] tracking-wide text-subtle uppercase">
          <tr>
            <th className="px-5 py-2.5 font-normal sm:px-6">Source</th>
            <th className="w-[104px] py-2.5 font-normal">Status</th>
            <th className="hidden py-2.5 font-normal md:table-cell">Detected by</th>
            <th className="hidden w-[90px] py-2.5 font-normal sm:table-cell">Incidents</th>
            <th className="hidden w-[150px] py-2.5 font-normal lg:table-cell">Next block</th>
            <th className="hidden w-[150px] py-2.5 font-normal sm:table-cell">Last 2 hours</th>
            <th className="hidden w-[100px] py-2.5 pr-6 font-normal xl:table-cell">Last seen</th>
          </tr>
        </thead>
        <tbody className="[&>tr+tr]:border-t [&>tr+tr]:border-line">
          {attackers.map((a) => (
            <tr key={a.ip} className="transition-colors hover:bg-surface-2">
              <td className="px-5 py-3.5 sm:px-6">
                <p className="truncate font-mono text-[13px] text-fg">{a.ip}</p>
                <p className="truncate text-[12px] text-subtle">{a.asset_id ? `Declared asset · ${a.asset_id}` : "Outsider"}</p>
              </td>
              <td className="py-3.5">
                <span className={cn("inline-flex items-center gap-1.5 text-[12.5px] capitalize", statusStyle[a.status])}>
                  <span className="size-1.5 rounded-full bg-current" />
                  {a.status}
                </span>
              </td>
              <td className="hidden py-3.5 md:table-cell">
                <p className="truncate text-[13.5px] text-muted">{a.rule_ids.map((r) => ruleInfo[r].short).join(", ")}</p>
              </td>
              <td className="hidden py-3.5 text-fg sm:table-cell num">{a.incidents.length}</td>
              <td className="hidden py-3.5 lg:table-cell">
                <span className="flex items-end gap-[3px]" title="Block length doubles with each repeat">
                  {[0, 1, 2, 3].map((k) => (
                    <span key={k} className={cn("w-2 rounded-[1px]", k <= a.block_count ? "bg-muted" : "bg-raise")} style={{ height: 4 + k * 4 }} />
                  ))}
                  <span className="ml-2 font-mono text-[12px] text-muted">{a.block_count === 0 ? "15 min" : `${15 * 2 ** a.block_count} min`}</span>
                </span>
              </td>
              <td className="hidden py-3.5 pr-6 sm:table-cell">
                <span className="block w-[120px]">
                  <Spark data={a.activity} color={a.status === "blocked" ? palette.threat : palette.subtle} w={120} h={28} />
                </span>
              </td>
              <td className="hidden py-3.5 pr-6 font-mono text-[12px] text-subtle xl:table-cell">{ago(a.last_seen, now)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Widget>
  );
}
