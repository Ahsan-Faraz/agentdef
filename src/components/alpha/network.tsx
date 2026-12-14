"use client";

import { useState, useSyncExternalStore } from "react";
import { Bot, Database, Eye, EyeOff, Globe, KeyRound, Laptop, Network as NetworkIcon, ScrollText, Server, Users, type LucideIcon } from "lucide-react";
import { Legend, PageTitle, Widget } from "@/components/alpha/ui";
import { assets, declaredLinks, ruleInfo, undeclaredLinks, zones, type Asset, type Attacker, type Link, type Zone } from "@/data/alpha";
import { ago, useAlpha } from "@/hooks/use-alpha";
import { cn } from "@/lib/utils";

const critColor: Record<Asset["criticality"], string> = {
  low: "#7d828a",
  medium: "#c5c8cd",
  high: "#b4c3fb",
  critical: "#5b7cfa",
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

/* ---------------- reduced motion ---------------- */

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

      <Widget
        title="Network map"
        icon={NetworkIcon}
        hint="Four zones joined by one router. Moving dots are traffic. Select a machine to trace its connections."
        bodyClassName="pt-4"
      >
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="clay-well rounded-[22px] p-2 sm:p-3">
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
          <Legend
            className="grid-flow-col"
            items={(Object.keys(critColor) as Asset["criticality"][]).map((k) => ({ label: k[0].toUpperCase() + k.slice(1), color: critColor[k] }))}
          />
          <span className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
            <span className="flex items-center gap-2 whitespace-nowrap">
              <svg width="24" height="6" aria-hidden><line x1="1" y1="3" x2="23" y2="3" stroke="#5f646d" strokeWidth="2" strokeLinecap="round" /></svg>Declared
            </span>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <svg width="24" height="6" aria-hidden><line x1="1" y1="3" x2="23" y2="3" stroke="#e05252" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" /></svg>Undeclared (REL-001)
            </span>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <Eye className="size-3.5 text-brand-light" />Watched by sensor
            </span>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <EyeOff className="size-3.5 text-subtle" />Blind spot
            </span>
          </span>
        </div>
      </Widget>

      <AttackersTable attackers={s.attackers} now={s.now} />
    </div>
  );
}

/* ---------------- selected node panel ---------------- */

function NodeInfo({ id, onClear }: { id: string | null; onClear: () => void }) {
  const s = useAlpha();
  const asset = assets.find((a) => a.id === id);
  const attacker = s.attackers.find((a) => a.ip === id);

  if (!id || (!asset && !attacker)) {
    return (
      <div className="clay-raised flex flex-col justify-center rounded-[22px] p-5 text-sm text-muted">
        <p className="font-medium text-fg">Select a machine</p>
        <p className="mt-1 leading-relaxed">Click any node on the map to see its owner, its allowed connections, and any connection it made that nobody declared.</p>
        <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
          <Mini label="Machines" value={assets.length} />
          <Mini label="Declared" value={declaredLinks.length} />
          <Mini label="Undeclared" value={undeclaredLinks.length} tone="text-critical" />
        </dl>
      </div>
    );
  }

  if (!asset && attacker) {
    return (
      <div className="clay-raised rounded-[22px] p-5">
        <Head title={attacker.ip} sub="Outsider" onClear={onClear} />
        <dl className="mt-4 grid grid-cols-2 gap-2">
          <Mini label="Incidents" value={attacker.incidents.length} />
          <Mini label="Times blocked" value={attacker.block_count} />
        </dl>
        <p className="mt-4 text-sm text-muted">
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
    <div className="clay-raised rounded-[22px] p-5">
      <Head title={a.id} sub={`${zones.find((z) => z.id === a.zone)?.label} zone · ${a.ip}`} onClear={onClear} />
      <dl className="mt-4 grid grid-cols-3 gap-2">
        <Mini label="Owner" value={a.owner} small />
        <Mini label="Criticality" value={a.criticality} small />
        <Mini label="Alerts" value={alerts} />
      </dl>
      <p className="mt-5 text-xs font-medium tracking-wide text-subtle uppercase">Connections</p>
      <ul className="mt-2 space-y-1.5">
        {links.map(({ l, ok }) => (
          <li key={l.join()} className="flex items-center gap-2 text-xs">
            <span className={cn("size-1.5 shrink-0 rounded-full", ok ? "bg-slate" : "bg-critical")} />
            <span className="truncate font-mono text-muted">
              {l[0] === a.id ? `to ${l[1]}` : `from ${l[0]}`} :{l[3]}
            </span>
            {!ok && <span className="ml-auto shrink-0 text-critical">undeclared</span>}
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
        <p className="truncate font-mono text-base text-fg">{title}</p>
        <p className="text-xs text-subtle">{sub}</p>
      </div>
      <button onClick={onClear} className="clay-raised shrink-0 rounded-full px-3 py-1 text-xs text-muted hover:text-fg">
        Clear
      </button>
    </div>
  );
}

function Mini({ label, value, tone, small }: { label: string; value: React.ReactNode; tone?: string; small?: boolean }) {
  return (
    <div className="clay-well rounded-2xl px-2 py-2.5">
      <dt className="text-[11px] text-subtle">{label}</dt>
      <dd className={cn("mt-0.5 truncate capitalize tabular-nums", small ? "text-sm" : "text-xl font-light", tone ?? "text-fg")}>{value}</dd>
    </div>
  );
}

/* ---------------- map ---------------- */

type Node = { id: string; sub: string; zone: Zone; color: string; icon: LucideIcon; blocked?: boolean; x: number; y: number };

function MapSvg({
  orientation,
  blocked,
  selected,
  onSelect,
}: {
  orientation: "h" | "v";
  blocked: string[];
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const reduced = useReducedMotion();
  const h = orientation === "h";
  const W = h ? 1000 : 340;
  const nodeW = h ? 184 : 155;
  const nodeH = h ? 54 : 52;
  const colW = 232;
  const perRow = 2; // phones: two machines per line keeps text large
  const maxOutsiders = h ? 3 : 2;

  const perZone = zones.map((z) => {
    const list: Omit<Node, "x" | "y">[] = assets
      .filter((a) => a.zone === z.id)
      .map((a) => ({ id: a.id, sub: a.ip, zone: a.zone, color: critColor[a.criticality], icon: assetIcon[a.id] ?? Server }));
    if (z.id === "internet")
      blocked.slice(0, maxOutsiders).forEach((ip) => list.push({ id: ip, sub: "blocked", zone: "internet", color: "#e05252", icon: Globe, blocked: true }));
    return list;
  });

  // vertical lanes grow with the number of node rows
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

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none" role="img" aria-label="Network map of the lab" onClick={() => onSelect(null)}>
      <defs>
        <filter id={`lift-${orientation}`} x="-20%" y="-30%" width="140%" height="180%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity="0.55" />
        </filter>
      </defs>

      {/* zone lanes */}
      {zones.map((z, zi) => {
        const x = h ? 15 + zi * (colW + 14) : 6;
        const y = h ? 14 : laneTop[zi];
        const w = h ? colW : W - 12;
        const hh = h ? 400 : laneH[zi];
        const EyeIcon = z.watched ? Eye : EyeOff;
        const pillW = z.watched ? 88 : 70;
        return (
          <g key={z.id}>
            <rect x={x} y={y} width={w} height={hh} rx="20" fill="#17181c" />
            <line x1={x + 20} y1={y + 0.5} x2={x + w - 20} y2={y + 0.5} stroke="rgb(255 255 255 / 0.07)" />
            <text x={x + 18} y={y + 31} fill="#ededee" fontSize="14" fontWeight="500">{z.label}</text>
            <g transform={`translate(${x + w - pillW - 14} ${y + 15})`}>
              <rect width={pillW} height="24" rx="12" fill={z.watched ? "rgb(91 124 250 / 0.16)" : "rgb(255 255 255 / 0.05)"} />
              <EyeIcon x="9" y="5" width="14" height="14" color={z.watched ? "#b4c3fb" : "#7d828a"} strokeWidth={2} />
              <text x="28" y="16" fontSize="11" fill={z.watched ? "#b4c3fb" : "#94989f"}>{z.watched ? "Watched" : "Blind"}</text>
            </g>
            {h && (
              <UpLink
                d={`M ${x + w / 2} ${y + hh} C ${x + w / 2} ${routerY - 30}, ${routerX} ${y + hh + 30}, ${routerX} ${routerY - 26}`}
                watched={z.watched}
                reduced={reduced}
              />
            )}
          </g>
        );
      })}

      {/* router hub */}
      {h && (
        <g>
          <circle cx={routerX} cy={routerY} r="34" fill="rgb(91 124 250 / 0.08)" />
          <circle cx={routerX} cy={routerY} r="24" fill="#202126" filter={`url(#lift-${orientation})`} />
          <NetworkIcon x={routerX - 9} y={routerY - 9} width="18" height="18" color="#b4c3fb" strokeWidth={1.8} />
          <text x={routerX + 44} y={routerY + 4} fontSize="12" fill="#a6a9af">Router · blocks are enforced here</text>
        </g>
      )}

      {/* declared + outsider links */}
      {[...declaredLinks, ...outsiderLinks].map((l) => {
        const d = path(l);
        const outsider = outsiderLinks.includes(l);
        return (
          <g key={`d-${l.join()}`} opacity={touches(l) ? 1 : 0.12} className="transition-opacity duration-300">
            <path d={d} fill="none" stroke={outsider ? "rgb(224 82 82 / 0.4)" : "#4a4e55"} strokeWidth="2" strokeLinecap="round" strokeDasharray={outsider ? "2 5" : undefined} />
            {!reduced && !outsider && (
              <circle r="3" fill="#b4c3fb">
                <animateMotion dur={`${3 + (l[3] % 5) * 0.4}s`} repeatCount="indefinite" path={d} />
              </circle>
            )}
          </g>
        );
      })}

      {/* undeclared links */}
      {undeclaredLinks.map((l) => {
        const d = path(l);
        return (
          <g key={`u-${l.join()}`} opacity={touches(l) ? 1 : 0.12} className="transition-opacity duration-300">
            <path d={d} fill="none" stroke="#e05252" strokeWidth="2" strokeDasharray="6 5" strokeLinecap="round" className="animate-dash" />
            {!reduced && (
              <circle r="3.5" fill="#e05252">
                <animateMotion dur="2.4s" repeatCount="indefinite" path={d} />
              </circle>
            )}
          </g>
        );
      })}

      {/* nodes */}
      {nodes.map((n) => {
        const Icon = n.icon;
        const isSel = selected === n.id;
        const linked = allLinks.some((l) => (l[0] === selected && l[1] === n.id) || (l[1] === selected && l[0] === n.id));
        const dim = selected !== null && !isSel && !linked;
        const label = h || n.id.length <= 13 ? n.id : `${n.id.slice(0, 12)}…`;
        const box = h ? 34 : 32;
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
            <rect
              width={nodeW}
              height={nodeH}
              rx={h ? 16 : 14}
              className="node-box"
              fill={n.blocked ? "#251719" : "#212227"}
              stroke={isSel ? "#5b7cfa" : n.blocked ? "rgb(224 82 82 / 0.55)" : "transparent"}
              strokeWidth="1.5"
              filter={`url(#lift-${orientation})`}
            />
            <line x1="14" y1="0.75" x2={nodeW - 14} y2="0.75" stroke="rgb(255 255 255 / 0.09)" />
            <rect x="10" y={(nodeH - box) / 2} width={box} height={box} rx="11" fill={n.color} fillOpacity="0.16" />
            <Icon x={10 + (box - 18) / 2} y={(nodeH - 18) / 2} width="18" height="18" color={n.color} strokeWidth={1.8} />
            <text x={h ? 54 : 50} y={h ? 24 : 23} fontSize={h ? 13 : 12.5} fill="#ededee" fontFamily="var(--font-geist-mono)">{label}</text>
            <text x={h ? 54 : 50} y={h ? 40 : 40} fontSize={h ? 11 : 11} fill={n.blocked ? "#f08a8a" : "#94989f"} fontFamily="var(--font-geist-mono)">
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
      <path d={d} fill="none" stroke={watched ? "rgb(91 124 250 / 0.55)" : "#34373d"} strokeWidth={watched ? 2.5 : 2} strokeDasharray={watched ? undefined : "3 6"} strokeLinecap="round" />
      {watched && !reduced && (
        <circle r="3" fill="#5b7cfa">
          <animateMotion dur="2.8s" repeatCount="indefinite" path={d} />
        </circle>
      )}
    </g>
  );
}

/* ---------------- attackers ---------------- */

const statusStyle: Record<Attacker["status"], string> = {
  blocked: "bg-critical/15 text-[#f08a8a]",
  pending: "bg-high/15 text-high",
  watching: "bg-white/[0.07] text-muted",
};

function AttackersTable({ attackers, now }: { attackers: Attacker[]; now: number | null }) {
  return (
    <Widget title="Known attackers" icon={Users} tone="#e05252" hint="Each repeat block doubles the block length" bodyClassName="p-0 pt-3">
      <table className="w-full table-fixed text-sm">
        <thead className="text-left text-xs text-muted">
          <tr>
            <th className="px-5 py-3 font-normal sm:px-6">Source</th>
            <th className="w-[104px] py-3 font-normal">Status</th>
            <th className="hidden py-3 font-normal md:table-cell">Detected by</th>
            <th className="hidden w-[96px] py-3 font-normal sm:table-cell">Incidents</th>
            <th className="hidden w-[150px] py-3 font-normal lg:table-cell">Next block</th>
            <th className="hidden w-[150px] py-3 font-normal sm:table-cell">Last 2 hours</th>
            <th className="hidden w-[100px] py-3 pr-6 font-normal xl:table-cell">Last seen</th>
          </tr>
        </thead>
        <tbody className="[&>tr]:border-t [&>tr]:border-white/[0.05]">
          {attackers.map((a) => (
            <tr key={a.ip} className="transition-colors hover:bg-white/[0.02]">
              <td className="px-5 py-3.5 sm:px-6">
                <p className="truncate font-mono text-sm text-fg">{a.ip}</p>
                <p className="truncate text-xs text-subtle">{a.asset_id ? `Declared asset · ${a.asset_id}` : "Outsider"}</p>
              </td>
              <td className="py-3.5">
                <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs capitalize", statusStyle[a.status])}>{a.status}</span>
              </td>
              <td className="hidden py-3.5 md:table-cell">
                <p className="truncate text-sm text-muted">{a.rule_ids.map((r) => ruleInfo[r].short).join(", ")}</p>
              </td>
              <td className="hidden py-3.5 text-fg tabular-nums sm:table-cell">{a.incidents.length}</td>
              <td className="hidden py-3.5 text-xs text-muted lg:table-cell">
                {a.block_count === 0 ? "15 min" : `${15 * 2 ** a.block_count} min`}
                {a.block_count > 0 && <span className="ml-1 text-subtle">(×{a.block_count} before)</span>}
              </td>
              <td className="hidden py-3.5 sm:table-cell">
                <Sparkline data={a.activity} hot={a.status === "blocked"} />
              </td>
              <td className="hidden py-3.5 pr-6 text-xs text-subtle xl:table-cell">{ago(a.last_seen, now)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Widget>
  );
}

function Sparkline({ data, hot }: { data: number[]; hot: boolean }) {
  const w = 120, hgt = 28;
  const max = Math.max(1, ...data);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, hgt - 3 - (v / max) * (hgt - 6)] as const);
  const last = pts[pts.length - 1];
  const color = hot ? "#e05252" : "#7d828a";
  return (
    <svg viewBox={`0 0 ${w} ${hgt}`} className="h-7 w-[120px] overflow-visible" aria-hidden>
      <polyline points={pts.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={color} />
    </svg>
  );
}
