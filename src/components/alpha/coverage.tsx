import { Fragment } from "react";
import { Activity, CheckCircle2, CircleAlert, Cpu, FlaskConical, Layers, ListTree, PieChart, Radar, Swords, TriangleAlert, Wrench } from "lucide-react";
import { BigStat, Donut, Legend, PageTitle, Pebble, Widget } from "@/components/alpha/ui";
import { campaign, campaignTotals, initialState, outcomeInfo, sensor, type Outcome, type Scenario } from "@/data/alpha";
import { cn, formatNumber } from "@/lib/utils";

const tracks: Scenario["track"][] = ["Recon", "Web", "Credential", "Lateral", "Exfiltration"];
const outcomes = Object.keys(outcomeInfo) as Outcome[];

export function CoverageView() {
  const totalRules = sensor.etRules + sensor.localRules;
  const maxClass = Math.max(...sensor.topClasstypes.map((c) => c.value));
  const before = campaignTotals("before");
  const after = campaignTotals("after");
  const blockPct = Math.round((sensor.mayBlock / sensor.etRules) * 100);

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <PageTitle title="Sensor & coverage" description="What Side A runs, how it was tested, and what it honestly cannot see." />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        <BigStat
          label="Rules loaded"
          hint={`${formatNumber(sensor.etRules)} ET Open + ${sensor.localRules} local`}
          icon={Layers}
          value={
            <>
              {(totalRules / 1000).toFixed(1)}
              <span className="text-[0.55em] text-muted">k</span>
            </>
          }
        />
        <BigStat label="Load failures" hint="Rules that failed to compile" icon={Wrench} value={sensor.loadFailures} tone="ok" />
        <BigStat
          label="Packets captured"
          hint={`Uptime ${sensor.health.uptime}`}
          icon={Activity}
          value={
            <>
              {(sensor.health.captured_packets / 1e6).toFixed(1)}
              <span className="text-[0.55em] text-muted">M</span>
            </>
          }
        />
        <BigStat label="Kernel drops" hint="Packets the sensor missed" icon={Radar} value={sensor.health.kernel_drops} tone="ok" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Widget title="Ruleset" icon={Cpu} hint={`${sensor.engine} · ${sensor.ruleset}, fetched ${sensor.fetched}`}>
          <p className="text-xs text-subtle">What a signature match is allowed to do</p>
          <p className="mt-2 text-5xl leading-none font-extralight tracking-[-0.04em] tabular-nums">
            {blockPct}
            <span className="text-xl text-muted">%</span>
          </p>
          <p className="mt-1 text-sm text-muted">of ET rules may trigger a block</p>
          <div className="clay-well mt-5 flex h-9 gap-1 rounded-full p-1">
            <span className="meter-in rounded-full bg-brand" style={{ width: `${(sensor.mayBlock / sensor.etRules) * 100}%` }} title={`May block: ${formatNumber(sensor.mayBlock)}`} />
            <span className="meter-in rounded-full bg-graphite" style={{ width: `${(sensor.recordOnly / sensor.etRules) * 100}%` }} title={`Record only: ${formatNumber(sensor.recordOnly)}`} />
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-2">
            {(
              [
                ["May block", sensor.mayBlock, "bg-brand"],
                ["Record only", sensor.recordOnly, "bg-graphite"],
                ["Reset conn.", sensor.reset, "bg-silver"],
              ] as const
            ).map(([l, v, c]) => (
              <div key={l} className="clay-raised rounded-2xl px-3 py-2.5">
                <dt className="flex items-center gap-1.5 text-[11px] text-subtle">
                  <span className={cn("size-1.5 rounded-full", c)} />
                  {l}
                </dt>
                <dd className="mt-1 text-base text-fg tabular-nums">{formatNumber(v)}</dd>
              </div>
            ))}
          </dl>
          <p className="clay-well mt-4 truncate rounded-full px-4 py-2 font-mono text-[11px] text-subtle" title={`SHA-256 ${sensor.sha256}`}>
            pinned sha256 {sensor.sha256.slice(0, 12)}…{sensor.sha256.slice(-6)}
          </p>
        </Widget>

        <Widget title="Rules by ET severity" icon={PieChart} tone="#df8740" hint="How the ruleset author rates each signature">
          <div className="flex flex-1 flex-col items-center justify-center gap-6 sm:flex-row lg:flex-col 2xl:flex-row">
            <div className="w-48 shrink-0">
              <Donut data={sensor.etSeverity} center={<>{(sensor.etRules / 1000).toFixed(1)}k</>} caption="ET rules" />
            </div>
            <Legend className="w-full" items={sensor.etSeverity.map((s) => ({ ...s, value: formatNumber(s.value) }))} />
          </div>
          <p className="clay-well mt-5 rounded-2xl px-4 py-3 text-xs leading-relaxed text-muted">
            Informational matches are recorded, never blocked. That explains most alerts with no block.
          </p>
        </Widget>

        <Widget title="Top rule classes" icon={ListTree} tone="#c5c8cd" hint="Largest signature families loaded">
          <ul className="space-y-4">
            {sensor.topClasstypes.map((c) => (
              <li key={c.label}>
                <div className="mb-1.5 flex justify-between gap-2 text-xs">
                  <span className="truncate font-mono text-muted">{c.label}</span>
                  <span className="text-fg tabular-nums">{formatNumber(c.value)}</span>
                </div>
                <div className="clay-well h-2.5 overflow-hidden rounded-full">
                  <div className="meter-in h-full rounded-full bg-silver/85" style={{ width: `${(c.value / maxClass) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Widget>
      </div>

      {/* campaign */}
      <Widget
        title="Attack campaign, attack by attack"
        icon={Swords}
        tone="#df8740"
        hint={`${campaign.length} network attacks · 9 Dec with 4 local rules, then 10 Dec with ET Open`}
        bodyClassName="p-0 pt-4"
      >
        <div className="grid grid-cols-3 gap-2 px-5 sm:max-w-xl sm:px-6">
          {outcomes.map((k) => (
            <div key={k} className="clay-raised rounded-2xl px-3 py-3 sm:px-4">
              <p className="flex items-center gap-1.5 text-[11px] text-subtle sm:text-xs">
                <span className="size-2 rounded-full" style={{ background: outcomeInfo[k].color }} />
                <span className="truncate">{outcomeInfo[k].label}</span>
              </p>
              <p className="mt-1 text-2xl font-extralight tabular-nums">
                <span className="text-subtle">{before[k]}</span>
                <span className="mx-1.5 text-base text-subtle">→</span>
                <span style={{ color: outcomeInfo[k].color }}>{after[k]}</span>
              </p>
            </div>
          ))}
        </div>

        <table className="mt-5 w-full table-fixed text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="w-12 py-3 pl-5 font-normal sm:w-16 sm:pl-6">ID</th>
              <th className="px-3 py-3 font-normal">Attack</th>
              <th className="w-[64px] py-3 text-center font-normal sm:w-[150px]">9 Dec</th>
              <th className="w-[64px] py-3 text-center font-normal sm:w-[150px]">10 Dec</th>
              <th className="hidden w-[120px] py-3 pr-6 text-right font-normal lg:table-cell">Blocked in</th>
            </tr>
          </thead>
          <tbody>
            {tracks.map((t) => {
              const rows = campaign.filter((c) => c.track === t);
              const stopped = rows.filter((r) => r.after === "stopped").length;
              return (
                <Fragment key={t}>
                  <tr>
                    <td colSpan={5} className="px-5 pt-5 pb-2 sm:px-6">
                      <span className="text-xs font-medium tracking-wide text-silver uppercase">{t}</span>
                      <span className="ml-2 text-xs text-subtle">
                        {stopped} of {rows.length} stopped
                      </span>
                    </td>
                  </tr>
                  {rows.map((c) => (
                    <tr key={c.id} className="border-t border-white/[0.04] transition-colors hover:bg-white/[0.02]">
                      <td className="py-2.5 pl-5 font-mono text-xs text-subtle sm:pl-6">{c.id}</td>
                      <td className="px-3 py-2.5">
                        <p className="truncate text-fg">{c.intent}</p>
                        {c.collateral && <p className="truncate text-xs text-high">Collateral: normal users saw failed requests</p>}
                      </td>
                      <td className="px-1 py-2.5 sm:px-3">
                        <OutcomeCell o={c.before} />
                      </td>
                      <td className="px-1 py-2.5 sm:px-3">
                        <OutcomeCell o={c.after} improved={c.after !== c.before} />
                      </td>
                      <td className="hidden py-2.5 pr-6 text-right font-mono text-xs text-muted tabular-nums lg:table-cell">
                        {c.blocked_s ? `${c.blocked_s.toFixed(1)} s` : "—"}
                      </td>
                    </tr>
                  ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        <div className="h-4" />
      </Widget>

      <div className="grid gap-4 lg:grid-cols-2">
        <Widget title="What the evidence cannot show" icon={CircleAlert} tone="#cfa83f" hint="Stated plainly, so nobody over-trusts the dashboard">
          <ul className="space-y-2.5">
            {initialState.coverage.map((c) => (
              <li key={c} className="clay-well flex gap-3 rounded-2xl px-4 py-3 text-sm leading-relaxed text-fg">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-medium" />
                {c}
              </li>
            ))}
          </ul>
        </Widget>
        <Widget title="Capabilities" icon={CheckCircle2} tone="#4ba57e" hint="Verified in the lab, or still lab-only">
          <ul className="space-y-2">
            {initialState.capabilities.map((c) => (
              <li key={c.name} className="clay-raised flex items-center gap-3 rounded-2xl px-3 py-2.5">
                <Pebble icon={c.status === "verified" ? CheckCircle2 : FlaskConical} tone={c.status === "verified" ? "#4ba57e" : "#7d828a"} size="sm" />
                <span className="flex-1 text-sm text-fg">{c.name}</span>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs", c.status === "verified" ? "bg-ok/15 text-ok" : "bg-white/[0.06] text-muted")}>
                  {c.status === "verified" ? "Verified" : "Lab only"}
                </span>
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
      className="flex h-8 items-center justify-center gap-1.5 rounded-full text-xs font-medium"
      style={{
        background: `${info.color}24`,
        color: info.color,
        boxShadow: improved ? `inset 0 0 0 1.5px ${info.color}aa` : "inset 0 1px 0 rgb(255 255 255 / 0.05)",
      }}
      title={info.label}
    >
      <span className="size-1.5 rounded-full" style={{ background: info.color }} />
      <span className="hidden sm:inline">{o === "stopped" ? "Stopped" : o === "detected" ? "Detected" : "Missed"}</span>
    </span>
  );
}
