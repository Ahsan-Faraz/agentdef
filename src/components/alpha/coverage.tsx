import { Fragment } from "react";
import { Kpi, KpiStrip, Legend, PageTitle, Widget } from "@/components/alpha/ui";
import { Bars, SplitBar, Waffle } from "@/components/alpha/viz";
import { campaign, campaignTotals, initialState, outcomeInfo, sensor, type Outcome, type Scenario } from "@/data/alpha";
import { palette } from "@/lib/palette";
import { cn, formatNumber } from "@/lib/utils";

const tracks: Scenario["track"][] = ["Recon", "Web", "Credential", "Lateral", "Exfiltration"];
const outcomes = Object.keys(outcomeInfo) as Outcome[];

/** Split 100 squares by share, largest remainder first, so they always add up. */
function hundred(parts: { value: number }[]) {
  const total = parts.reduce((t, p) => t + p.value, 0);
  const raw = parts.map((p) => (p.value / total) * 100);
  const out = raw.map(Math.floor);
  const order = raw.map((r, i) => ({ i, rem: r - Math.floor(r) })).sort((a, b) => b.rem - a.rem);
  for (let k = 0; k < 100 - out.reduce((a, b) => a + b, 0); k++) out[order[k].i]++;
  return out;
}

export function CoverageView() {
  const totalRules = sensor.etRules + sensor.localRules;
  const before = campaignTotals("before");
  const after = campaignTotals("after");
  const blockPct = Math.round((sensor.mayBlock / sensor.etRules) * 100);
  const squares = hundred(sensor.etSeverity);
  const waffle = sensor.etSeverity.flatMap((s, i) => Array.from({ length: squares[i] }, () => ({ color: s.color, title: s.label })));

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <PageTitle title="Sensor & coverage" description="What Side A runs, how it was tested, and what it honestly cannot see." />

      <KpiStrip>
        <Kpi label="Rules loaded" value={(totalRules / 1000).toFixed(1)} unit="k" hint={`${formatNumber(sensor.etRules)} ET Open + ${sensor.localRules} local`} figure={<SplitBar height={8} parts={[{ label: "May block", value: sensor.mayBlock, color: palette.fg }, { label: "Record only", value: sensor.recordOnly, color: palette.lineStrong }]} />} />
        <Kpi label="Load failures" value={sensor.loadFailures} tone="ok" hint="rules that failed to compile" figure={<Meter pct={1 - sensor.loadFailures / totalRules} label="compiled" />} />
        <Kpi label="Packets captured" value={(sensor.health.captured_packets / 1e6).toFixed(1)} unit="M" hint={`uptime ${sensor.health.uptime}`} figure={<Meter pct={1 - sensor.health.kernel_drops / Math.max(1, sensor.health.captured_packets)} label="inspected" />} />
        <Kpi label="Kernel drops" value={sensor.health.kernel_drops} tone="ok" hint="packets the sensor missed" figure={<Meter pct={1 - sensor.health.kernel_drops / Math.max(1, sensor.health.captured_packets)} label="kept" />} />
      </KpiStrip>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-3">
        <Widget title="Ruleset" hint={`${sensor.engine} · ${sensor.ruleset}, fetched ${sensor.fetched}`}>
          <p className="text-[12.5px] text-subtle">What a signature match is allowed to do</p>
          <p className="mt-3 text-[56px] leading-none font-bold tracking-[-0.05em] num">
            {blockPct}
            <span className="text-[22px] font-normal text-subtle">%</span>
          </p>
          <p className="mt-1 text-[14px] text-muted">of ET rules may trigger a block</p>
          <div className="mt-6">
            <SplitBar
              height={12}
              parts={[
                { label: "May block", value: sensor.mayBlock, color: palette.fg },
                { label: "Record only", value: sensor.recordOnly, color: palette.lineStrong },
              ]}
            />
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4">
            {(
              [
                ["May block", sensor.mayBlock, palette.fg],
                ["Record only", sensor.recordOnly, palette.lineStrong],
                ["Reset conn.", sensor.reset, palette.muted],
              ] as const
            ).map(([l, v, c]) => (
              <div key={l}>
                <dt className="flex items-center gap-1.5 text-[11.5px] text-subtle">
                  <span className="size-2 rounded-[2px]" style={{ background: c }} />
                  {l}
                </dt>
                <dd className="mt-1 text-[15px] font-semibold text-fg num">{formatNumber(v)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-auto truncate pt-5 font-mono text-[11.5px] text-faint" title={`SHA-256 ${sensor.sha256}`}>
            pinned sha256 {sensor.sha256.slice(0, 12)}…{sensor.sha256.slice(-6)}
          </p>
        </Widget>

        <Widget title="Rules by ET severity" hint="Each square is 1% of the ruleset">
          <div className="flex flex-1 flex-col gap-6 sm:flex-row sm:items-center lg:flex-col lg:items-start 2xl:flex-row 2xl:items-center">
            <Waffle items={waffle} cols={10} size={17} gap={3} />
            <Legend className="w-full" items={sensor.etSeverity.map((s) => ({ ...s, value: formatNumber(s.value) }))} />
          </div>
          <p className="mt-5 border-t border-line pt-4 text-[12.5px] leading-relaxed text-muted">Informational matches are recorded, never blocked. That explains most alerts with no block.</p>
        </Widget>

        <Widget title="Top rule classes" hint="Largest signature families loaded">
          <Bars mono rows={sensor.topClasstypes.map((c, i) => ({ label: c.label, value: c.value, color: i === 0 ? palette.fg : palette.muted }))} />
        </Widget>
      </div>

      {/* campaign */}
      <Widget title="Attack campaign, attack by attack" hint={`${campaign.length} network attacks · 9 Dec with 4 local rules, then 10 Dec with ET Open`} bodyClassName="p-0 pt-4">
        <dl className="grid grid-cols-3 border-y border-line [&>div+div]:border-l [&>div+div]:border-line">
          {outcomes.map((k) => (
            <div key={k} className="px-5 py-4 sm:px-6">
              <dt className="flex items-center gap-1.5 text-[12px] text-subtle">
                <span className="size-2 rounded-[2px]" style={{ background: outcomeInfo[k].color }} />
                <span className="truncate">{outcomeInfo[k].label}</span>
              </dt>
              <dd className="mt-2 flex items-baseline gap-2 num">
                <span className="text-[20px] font-semibold text-faint">{before[k]}</span>
                <span className="text-[13px] text-faint">→</span>
                <span className="text-[34px] leading-none font-bold tracking-[-0.04em]" style={{ color: outcomeInfo[k].color }}>
                  {after[k]}
                </span>
              </dd>
            </div>
          ))}
        </dl>

        <table className="w-full table-fixed text-[14px]">
          <thead className="text-left font-mono text-[11.5px] tracking-wide text-subtle uppercase">
            <tr>
              <th className="w-12 py-3 pl-5 font-normal sm:w-16 sm:pl-6">ID</th>
              <th className="px-3 py-3 font-normal">Attack</th>
              <th className="w-[64px] py-3 text-center font-normal sm:w-[140px]">9 Dec</th>
              <th className="w-[64px] py-3 text-center font-normal sm:w-[140px]">10 Dec</th>
              <th className="hidden w-[120px] py-3 pr-6 text-right font-normal lg:table-cell">Blocked in</th>
            </tr>
          </thead>
          <tbody>
            {tracks.map((t) => {
              const rows = campaign.filter((c) => c.track === t);
              const stopped = rows.filter((r) => r.after === "stopped").length;
              return (
                <Fragment key={t}>
                  <tr className="border-t border-line">
                    <td colSpan={5} className="px-5 pt-5 pb-2 sm:px-6">
                      <span className="text-[13px] font-semibold text-fg">{t}</span>
                      <span className="ml-2 font-mono text-[12px] text-subtle">
                        {stopped} of {rows.length} stopped
                      </span>
                    </td>
                  </tr>
                  {rows.map((c) => (
                    <tr key={c.id} className="transition-colors hover:bg-surface-2">
                      <td className="py-2 pl-5 font-mono text-[12px] text-faint sm:pl-6">{c.id}</td>
                      <td className="px-3 py-2">
                        <p className="truncate text-fg">{c.intent}</p>
                        {c.collateral && <p className="truncate text-[12px] text-wait">Collateral: normal users saw failed requests</p>}
                      </td>
                      <td className="px-1 py-2 sm:px-3">
                        <OutcomeCell o={c.before} />
                      </td>
                      <td className="px-1 py-2 sm:px-3">
                        <OutcomeCell o={c.after} improved={c.after !== c.before} />
                      </td>
                      <td className="hidden py-2 pr-6 text-right font-mono text-[11.5px] text-muted lg:table-cell num">{c.blocked_s ? `${c.blocked_s.toFixed(1)} s` : "—"}</td>
                    </tr>
                  ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        <div className="h-4" />
      </Widget>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Widget title="What the evidence cannot show" hint="Stated plainly, so nobody over-trusts the dashboard">
          <ol className="divide-y divide-line border-y border-line">
            {initialState.coverage.map((c, i) => (
              <li key={c} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 py-3.5 text-[14px] leading-relaxed text-fg">
                <span className="pt-0.5 font-mono text-[12px] text-wait">0{i + 1}</span>
                {c}
              </li>
            ))}
          </ol>
        </Widget>
        <Widget title="Capabilities" hint="Verified in the lab, or still lab-only">
          <ul className="divide-y divide-line border-y border-line">
            {initialState.capabilities.map((c) => (
              <li key={c.name} className="flex items-center gap-3 py-3">
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[11.5px]", c.status === "verified" ? "bg-ok/15 text-ok" : "border border-line-strong text-faint")}>{c.status === "verified" ? "✓" : "·"}</span>
                <span className="flex-1 text-[14px] text-fg">{c.name}</span>
                <span className={cn("font-mono text-[11.5px]", c.status === "verified" ? "text-ok" : "text-subtle")}>{c.status === "verified" ? "verified" : "lab only"}</span>
              </li>
            ))}
          </ul>
        </Widget>
      </div>
    </div>
  );
}

function OutcomeCell({ o, improved }: { o: Outcome; improved?: boolean }) {
  const info = outcomeInfo[o];
  return (
    <span
      className="flex h-7 items-center justify-center gap-1.5 rounded-[6px] text-[12px] font-medium"
      style={{ background: `${info.color}1f`, color: info.color, boxShadow: improved ? `inset 0 0 0 1px ${info.color}` : undefined }}
      title={info.label}
    >
      <span className="size-1.5 rounded-full" style={{ background: info.color }} />
      <span className="hidden sm:inline">{o === "stopped" ? "Stopped" : o === "detected" ? "Detected" : "Missed"}</span>
    </span>
  );
}

/** A full-width health bar for the number tiles: green share, with the percentage. */
function Meter({ pct, label }: { pct: number; label: string }) {
  return (
    <span className="block">
      <span className="block h-2 overflow-hidden rounded-full bg-raise">
        <span className="grow-x block h-full rounded-full bg-ok" style={{ width: `${pct * 100}%` }} />
      </span>
      <span className="mt-2 block font-mono text-[11.5px] text-subtle num">
        {(pct * 100).toFixed(pct === 1 ? 0 : 3)}% {label}
      </span>
    </span>
  );
}
