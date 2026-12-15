"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AgentStatus } from "@/components/alpha/live";
import { Kpi, KpiStrip, Legend, PageTitle, SeverityTag, VerdictTag, Widget, WidgetLink } from "@/components/alpha/ui";
import { Dumbbell, Flow, RadialClock, Ring, Spark, SplitBar, Treemap, Waffle } from "@/components/alpha/viz";
import {
  alertsByHour,
  assessmentInfo,
  campaign,
  campaignTotals,
  outcomeInfo,
  responseTimes,
  ruleInfo,
  severityInfo,
  type Assessment,
  type Outcome,
  type RuleId,
  type Scenario,
} from "@/data/alpha";
import { ago, clock, useAlpha } from "@/hooks/use-alpha";
import { palette } from "@/lib/palette";
import { cn, formatNumber } from "@/lib/utils";

const tracks: Scenario["track"][] = ["Recon", "Web", "Credential", "Lateral", "Exfiltration"];

export function OverviewView() {
  const s = useAlpha();
  const live = s.now !== null;

  // detectors, ranked
  const byRule = new Map<RuleId, number>();
  s.alerts.forEach((a) => byRule.set(a.rule_id, (byRule.get(a.rule_id) ?? 0) + 1));
  const ruleRows = [...byRule.entries()].sort((a, b) => b[1] - a[1]);

  // AI verdicts, one square per recent alert
  const verdictKeys = Object.keys(assessmentInfo) as Assessment[];
  const verdicts = verdictKeys.map((k) => ({ key: k, label: assessmentInfo[k].label, value: s.alerts.filter((a) => a.investigation?.assessment === k).length, color: assessmentInfo[k].color }));
  const notInvestigated = s.alerts.filter((a) => !a.investigation).length;
  const squares = [
    ...verdicts.flatMap((v) => Array.from({ length: v.value }, () => ({ color: v.color, title: v.label }))),
    ...Array.from({ length: notInvestigated }, () => ({ color: "", hatch: true, title: "Not investigated" })),
  ];

  // severity mix
  const severities = (["high", "medium", "low"] as const).map((k) => ({ label: severityInfo[k].label, value: s.alerts.filter((a) => a.severity === k).length, color: severityInfo[k].color }));

  // alert → action, as two chains that only ever narrow
  const total = s.alerts.length;
  const investigation = [
    { label: "Alerts", value: total },
    { label: "Investigated", value: s.alerts.filter((a) => a.investigation).length },
    { label: "Suspicious or unsure", value: s.alerts.filter((a) => a.investigation && ["suspicious", "needs_review"].includes(a.investigation.assessment)).length },
  ];
  const response = [
    { label: "Alerts", value: total },
    { label: "Block requested", value: s.alerts.filter((a) => a.response && a.response.outcome !== "recorded").length },
    { label: "Enforced", value: s.alerts.filter((a) => a.response?.enforced_s != null).length, color: palette.ok },
  ];

  // median seconds from first packet to router block
  const enforced = responseTimes.map((r) => r.enforced).sort((x, y) => x - y);
  const median = enforced[Math.floor(enforced.length / 2)];
  const requested = responseTimes.map((r) => r.requested).sort((x, y) => x - y);
  const requestedMedian = requested[Math.floor(requested.length / 2)];
  const hourly = alertsByHour.map((h) => h.low + h.medium + h.high);

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <PageTitle title="Dashboard" description="What was detected, what was done about it, and what the AI concluded.">
        <AgentStatus />
      </PageTitle>

      <KpiStrip>
        <Kpi label="Alerts" value={formatNumber(s.kpis.alerts)} hint={`${s.kpis.incidents} incidents · last 24 h`} href="/dashboard/detections" figure={<Spark data={hourly} />} />
        <Kpi
          label="IPs blocked"
          value={s.kpis.blocked}
          tone="ok"
          hint="enforced at the router, each with an expiry"
          href="/dashboard/response"
          figure={
            <div className="flex gap-2">
              {s.blocks.slice(0, 6).map((b) => {
                const left = s.now !== null && b.expires_ms ? (b.expires_ms - s.now) / 1000 : b.enforcer_expires_in;
                return <Ring key={b.ip} pct={left / b.ttl_seconds} size={26} stroke={2.5} color={palette.ok} />;
              })}
            </div>
          }
        />
        <Kpi
          label="Awaiting approval"
          value={s.kpis.pending}
          tone={s.kpis.pending > 0 ? "warn" : undefined}
          hint={s.kpis.pending ? "held by the safety rules for a person" : "nothing waiting"}
          href="/dashboard/response"
          figure={
            <ul className="space-y-1 font-mono text-[12px]">
              {s.pending.slice(0, 2).map((p) => (
                <li key={p.id} className="flex justify-between gap-2 text-muted">
                  <span className="truncate">{p.ip}</span>
                  <span className="text-faint">{p.trigger}</span>
                </li>
              ))}
            </ul>
          }
        />
        <Kpi
          label="Detection to block"
          value={median}
          unit="s"
          hint="median, first packet to enforced block"
          figure={
            <div className="relative h-4">
              <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
              {enforced.map((v) => (
                <span key={v} className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${(v / 16) * 100}%`, background: v === median ? palette.fg : palette.faint }} />
              ))}
            </div>
          }
        />
      </KpiStrip>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Widget title="From alert to action" hint="Two paths run side by side: the AI's read, and the block" className="md:col-span-2 xl:col-span-1">
          <div className="flex flex-1 flex-col justify-center gap-5">
            <div>
              <p className="eyebrow mb-1">AI investigation</p>
              <Flow id="flow-ai" steps={investigation} span={58} />
            </div>
            <div className="border-t border-line pt-5">
              <p className="eyebrow mb-1">Response</p>
              <Flow id="flow-rs" steps={response} span={58} />
            </div>
          </div>
        </Widget>
        <Widget title="Alerts by detector" hint="Which rule fired, sized by share">
          <Treemap items={ruleRows.map(([r, n]) => ({ label: ruleInfo[r].short, sub: ruleInfo[r].surface, value: n }))} />
        </Widget>
        <Widget title="Alert activity" hint="Alerts per hour, last 24 h. Hover an hour.">
          <RadialClock data={alertsByHour} colors={{ low: severityInfo.low.color, medium: severityInfo.medium.color, high: severityInfo.high.color }} />
          <Legend className="mt-4 grid-flow-col justify-center" items={(["high", "medium", "low"] as const).map((k) => ({ label: severityInfo[k].label, color: severityInfo[k].color }))} />
        </Widget>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
        <Widget title="AI verdicts" hint="One square per recent alert, coloured by the AI's read">
          <div className="flex flex-1 flex-col justify-between gap-6">
            <Waffle items={squares} cols={5} size={34} gap={5} />
            <Legend items={[...verdicts.map((v) => ({ label: v.label, value: v.value, color: v.color })), { label: "Not investigated", value: notInvestigated, color: palette.lineStrong }]} />
          </div>
        </Widget>

        <Widget title="Alerts by severity" hint="How serious the sensor rated them">
          <div className="flex flex-1 flex-col justify-between gap-6">
            <dl className="grid grid-cols-3 gap-3">
              {severities.map((v) => (
                <div key={v.label}>
                  <dt className="flex items-center gap-1.5 text-[12px] text-muted">
                    <span className="size-2 rounded-[2px]" style={{ background: v.color }} />
                    {v.label}
                  </dt>
                  <dd className="mt-2 text-[40px] leading-none font-bold tracking-[-0.05em] num" style={{ color: v.color === palette.subtle ? palette.fg : v.color }}>
                    {v.value}
                  </dd>
                </div>
              ))}
            </dl>
            <div>
              <SplitBar parts={severities} height={12} />
              <p className="mt-3 text-[12.5px] leading-relaxed text-subtle">
                {severities[0].value} of {s.alerts.length} recent alerts are high severity. Informational signatures are recorded but never block.
              </p>
            </div>
          </div>
        </Widget>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-12">
        <Widget title="Most recent detections" action={<WidgetLink href="/dashboard/detections" />} className="xl:col-span-7" bodyClassName="px-2 pb-2 sm:px-3">
          <ul>
            {s.alerts.slice(0, 6).map((a) => (
              <li key={a.incident_id} className="border-t border-line first:border-t-0">
                <Link href={`/dashboard/detections?alert=${encodeURIComponent(a.incident_id)}`} className="group flex items-center gap-4 rounded-[8px] px-3 py-3 transition-colors hover:bg-surface-2">
                  <SeverityTag severity={a.severity} compact />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline gap-3">
                      <span className="truncate text-[14px] text-fg">{ruleInfo[a.rule_id].name}</span>
                      <span className="hidden font-mono text-[11.5px] text-faint sm:inline">{ruleInfo[a.rule_id].surface}</span>
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[12px] text-subtle">
                      {a.src_ip} → {a.dst}
                    </p>
                  </div>
                  <span className="hidden shrink-0 sm:inline-flex">
                    <VerdictTag assessment={a.investigation?.assessment} />
                  </span>
                  <span className="w-14 shrink-0 text-right font-mono text-[11.5px] text-subtle" title={a.alerted_at}>
                    {live ? ago(a.alerted_at, s.now) : clock(a.alerted_at, live, false)}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-faint transition-colors group-hover:text-fg" />
                </Link>
              </li>
            ))}
          </ul>
        </Widget>

        <Widget title="Response speed" hint="From first packet to block requested (○) and enforced at the router (●)" className="xl:col-span-5">
          <dl className="mb-3 grid grid-cols-2 gap-4 border-b border-line pb-5">
            <div>
              <dt className="text-[12.5px] text-subtle">Median to request</dt>
              <dd className="mt-1.5 text-[40px] leading-none font-bold tracking-[-0.05em] num">
                {requestedMedian}
                <span className="ml-1 text-[16px] font-normal text-subtle">s</span>
              </dd>
            </div>
            <div>
              <dt className="text-[12.5px] text-subtle">Median to enforce</dt>
              <dd className="mt-1.5 text-[40px] leading-none font-bold tracking-[-0.05em] text-ok num">
                {median}
                <span className="ml-1 text-[16px] font-normal text-subtle">s</span>
              </dd>
            </div>
          </dl>
          <Dumbbell rows={responseTimes.map((r) => ({ label: r.ip, sub: ruleInfo[r.rule].short, a: r.requested, b: r.enforced }))} />
        </Widget>
      </div>

      <CampaignSummary />
    </div>
  );
}

/* ---------------- Campaign before / after ---------------- */

function CampaignSummary() {
  const before = campaignTotals("before");
  const after = campaignTotals("after");
  const outcomes = Object.keys(outcomeInfo) as Outcome[];
  const runs = [
    { key: "before" as const, date: "9 Dec", rules: "4 local rules" },
    { key: "after" as const, date: "10 Dec", rules: "53,215 ET Open rules" },
  ];
  return (
    <Widget
      title="Attack campaign results"
      hint={`${campaign.length} scripted attacks against the lab, run before and after loading the full ruleset`}
      action={<WidgetLink href="/dashboard/coverage">Every attack</WidgetLink>}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-12 xl:items-end">
        {/* two nights, one bar per attack */}
        <div className="space-y-5 xl:col-span-8">
          {runs.map((run) => (
            <div key={run.key} className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center sm:gap-5">
              <p>
                <span className="block text-[17px] font-semibold tracking-[-0.02em]">{run.date}</span>
                <span className="text-[12px] text-subtle">{run.rules}</span>
              </p>
              <div className="flex h-14 gap-[clamp(6px,1vw,14px)]">
                {tracks.map((t) => {
                  const rows = campaign.filter((c) => c.track === t);
                  return (
                    <div key={t} className="flex min-w-0 gap-[3px]" style={{ flex: rows.length }}>
                      {rows.map((c, i) => (
                        <span key={c.id} title={`${c.id} ${c.intent}: ${outcomeInfo[c[run.key]].label}`} className="grow-y flex-1 rounded-[3px]" style={{ background: outcomeInfo[c[run.key]].color, ...delayStyle((run.key === "after" ? 300 : 0) + i * 40) }} />
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <div className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-5">
            <span className="hidden sm:block" />
            <div className="flex gap-[clamp(6px,1vw,14px)]">
              {tracks.map((t) => (
                <span key={t} className="min-w-0 truncate text-[12px] text-subtle" style={{ flex: campaign.filter((c) => c.track === t).length }}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* what changed */}
        <dl className="grid grid-cols-3 gap-4 xl:col-span-4 xl:grid-cols-1 xl:gap-0 xl:divide-y xl:divide-line xl:border-l xl:border-line xl:pl-8">
          {outcomes.map((o) => {
            const d = after[o] - before[o];
            return (
              <div key={o} className="xl:flex xl:items-baseline xl:justify-between xl:py-3">
                <dt className="flex items-center gap-2 text-[13px] text-muted">
                  <span className="size-2.5 rounded-[2px]" style={{ background: outcomeInfo[o].color }} />
                  {o === "stopped" ? "Stopped" : o === "detected" ? "Detected only" : "Missed"}
                </dt>
                <dd className="mt-1 flex items-baseline gap-2 xl:mt-0">
                  <span className="text-[13px] text-subtle num">{before[o]} →</span>
                  <span className="text-[32px] leading-none font-bold tracking-[-0.04em] num" style={{ color: outcomeInfo[o].color }}>
                    {after[o]}
                  </span>
                  <span className={cn("font-mono text-[12px] num", d === 0 ? "text-subtle" : (o === "missed" ? d < 0 : d > 0) ? "text-ok" : "text-threat")}>
                    {d > 0 ? `+${d}` : d === 0 ? "±0" : d}
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </Widget>
  );
}

const delayStyle = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;
