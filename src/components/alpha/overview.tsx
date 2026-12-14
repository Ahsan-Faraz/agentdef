"use client";

import Link from "next/link";
import { Activity, Ban, BellRing, ChevronRight, Clock3, Radar, Sparkles, Swords, Timer } from "lucide-react";
import { AlertActivityChart } from "@/components/alpha/activity-chart";
import { AgentStatus } from "@/components/alpha/live";
import { BigStat, Donut, Legend, PageTitle, SeverityTag, VerdictTag, Widget, WidgetLink } from "@/components/alpha/ui";
import {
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
} from "@/data/alpha";
import { ago, clock, useAlpha } from "@/hooks/use-alpha";
import { cn, formatNumber } from "@/lib/utils";

const detectorColors = ["#5b7cfa", "#b4c3fb", "#c5c8cd", "#7d828a", "#4a4e55"];

export function OverviewView() {
  const s = useAlpha();
  const live = s.now !== null;

  // detectors: top 4 + other
  const byRule = new Map<RuleId, number>();
  s.alerts.forEach((a) => byRule.set(a.rule_id, (byRule.get(a.rule_id) ?? 0) + 1));
  const ruleRows = [...byRule.entries()].sort((a, b) => b[1] - a[1]);
  const detectorData = [
    ...ruleRows.slice(0, 4).map(([r, n], i) => ({ label: ruleInfo[r].short, value: n, color: detectorColors[i] })),
    ...(ruleRows.length > 4 ? [{ label: "Other", value: ruleRows.slice(4).reduce((t, [, n]) => t + n, 0), color: detectorColors[4] }] : []),
  ];

  // AI verdicts
  const verdicts = (Object.keys(assessmentInfo) as Assessment[]).map((k) => ({
    label: assessmentInfo[k].label,
    value: s.alerts.filter((a) => a.investigation?.assessment === k).length,
    color: assessmentInfo[k].color,
  }));
  const investigated = verdicts.reduce((t, v) => t + v.value, 0);

  // severity mix
  const severities = (["high", "medium", "low"] as const).map((k) => ({
    label: severityInfo[k].label,
    value: s.alerts.filter((a) => a.severity === k).length,
    color: severityInfo[k].color,
  }));

  // median seconds from first packet to router block
  const enforced = responseTimes.map((r) => r.enforced).sort((x, y) => x - y);
  const median = enforced[Math.floor(enforced.length / 2)];

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <PageTitle title="Overview" description="What was detected, what was done about it, and what the AI concluded.">
        <AgentStatus />
      </PageTitle>

      {/* the four numbers that matter */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <BigStat size="lg" label="Alerts" icon={BellRing} value={formatNumber(s.kpis.alerts)} href="/dashboard/detections" />
        <BigStat size="lg" label="IPs blocked" icon={Ban} value={s.kpis.blocked} tone="ok" href="/dashboard/response" />
        <BigStat
          size="lg"
          label="Awaiting approval"
          icon={Clock3}
          value={s.kpis.pending}
          tone={s.kpis.pending > 0 ? "warn" : undefined}
          href="/dashboard/response"
        />
        <BigStat
          size="lg"
          label="Detection to block"
          icon={Timer}
          value={
            <>
              {median}
              <span className="ml-1 text-[0.4em] text-muted">s</span>
            </>
          }
        />
      </div>

      {/* charts first */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ChartCard title="AI verdicts" icon={Sparkles} hint="The AI's read of each investigated alert" data={verdicts} center={investigated} caption="investigated" />
        <ChartCard title="Alerts by detector" icon={Radar} tone="#c5c8cd" hint="Which rule fired" data={detectorData} center={s.alerts.length} caption="recent alerts" />
        <ChartCard
          title="Alerts by severity"
          icon={Activity}
          tone="#e05252"
          hint="How serious the sensor rated them"
          data={severities}
          center={s.alerts.length}
          caption="recent alerts"
          className="md:col-span-2 xl:col-span-1"
        />
      </div>

      {/* activity + recent */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Widget
          title="Alert activity"
          icon={Activity}
          hint="Alerts per hour, last 24 hours, by sensor severity"
          className="xl:col-span-2"
          action={<Legend className="hidden grid-flow-col sm:grid" items={(["high", "medium", "low"] as const).map((k) => ({ label: severityInfo[k].label, color: severityInfo[k].color }))} />}
          bodyClassName="pt-3"
        >
          <AlertActivityChart />
        </Widget>

        <Widget title="Most recent detections" icon={BellRing} tone="#e05252" action={<WidgetLink href="/dashboard/detections" />} bodyClassName="px-3 pt-3 pb-3">
          <ul className="space-y-1">
            {s.alerts.slice(0, 5).map((a) => (
              <li key={a.incident_id}>
                <Link
                  href={`/dashboard/detections?alert=${encodeURIComponent(a.incident_id)}`}
                  className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-white/[0.04]"
                >
                  <SeverityTag severity={a.severity} compact />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline gap-2">
                      <span className="truncate text-sm text-fg">{ruleInfo[a.rule_id].name}</span>
                      <span className="ml-auto shrink-0 text-xs text-subtle tabular-nums" title={a.alerted_at}>
                        {live ? ago(a.alerted_at, s.now) : clock(a.alerted_at, live, false)}
                      </span>
                    </p>
                    <p className="mt-1 flex items-center gap-2">
                      <span className="truncate font-mono text-xs text-subtle">
                        {a.src_ip} → {a.dst}
                      </span>
                      <span className="ml-auto hidden shrink-0 sm:inline-flex">
                        <VerdictTag assessment={a.investigation?.assessment} />
                      </span>
                    </p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-subtle group-hover:text-fg" />
                </Link>
              </li>
            ))}
          </ul>
        </Widget>
      </div>

      <CampaignSummary />
    </div>
  );
}

function ChartCard({
  title,
  icon,
  tone,
  hint,
  data,
  center,
  caption,
  className,
}: {
  title: string;
  icon: React.ElementType;
  tone?: string;
  hint: string;
  data: { label: string; value: number; color: string }[];
  center: number;
  caption: string;
  className?: string;
}) {
  return (
    <Widget title={title} icon={icon} tone={tone} hint={hint} className={className}>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 sm:flex-row">
        <div className="w-48 shrink-0 sm:w-52">
          <Donut data={data} center={center} caption={caption} />
        </div>
        <Legend className="w-full sm:w-auto sm:min-w-0 sm:flex-1" items={data} />
      </div>
    </Widget>
  );
}

/* ---------------- Campaign before / after ---------------- */

function CampaignSummary() {
  const before = campaignTotals("before");
  const after = campaignTotals("after");
  const rows: { label: string; date: string; t: Record<Outcome, number> }[] = [
    { label: "4 local rules", date: "9 Dec", t: before },
    { label: "ET Open, 53,215 rules", date: "10 Dec", t: after },
  ];
  return (
    <Widget
      title="Attack campaign results"
      icon={Swords}
      tone="#df8740"
      hint={`${campaign.length} scripted network attacks against the lab, before and after loading ET Open`}
      action={<WidgetLink href="/dashboard/coverage">Every attack</WidgetLink>}
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="space-y-5">
          {rows.map((r) => (
            <div key={r.date}>
              <p className="mb-2 flex items-baseline gap-2 text-sm">
                <span className="text-fg">{r.date}</span>
                <span className="text-xs text-subtle">{r.label}</span>
              </p>
              <div className="clay-well flex h-9 gap-1 overflow-hidden rounded-full p-1">
                {(Object.keys(outcomeInfo) as Outcome[]).map((k) =>
                  r.t[k] > 0 ? (
                    <span
                      key={k}
                      className="meter-in flex items-center rounded-full px-3 text-xs font-semibold text-black/75 tabular-nums"
                      style={{ width: `${(r.t[k] / campaign.length) * 100}%`, background: outcomeInfo[k].color }}
                      title={`${outcomeInfo[k].label}: ${r.t[k]}`}
                    >
                      {r.t[k]}
                    </span>
                  ) : null,
                )}
              </div>
            </div>
          ))}
          <Legend className="grid-cols-1 sm:grid-flow-col sm:grid-cols-none sm:justify-start" items={(Object.keys(outcomeInfo) as Outcome[]).map((k) => ({ label: outcomeInfo[k].label, color: outcomeInfo[k].color }))} />
        </div>
        <dl className="grid grid-cols-3 gap-2 lg:w-[440px]">
          {(Object.keys(outcomeInfo) as Outcome[]).map((k) => {
            const d = after[k] - before[k];
            return (
              <div key={k} className="clay-raised rounded-2xl px-4 py-4">
                <dt className="text-xs text-subtle">{outcomeInfo[k].label}</dt>
                <dd className="mt-2 text-4xl font-extralight tabular-nums">{after[k]}</dd>
                <dd className={cn("mt-1 text-xs tabular-nums", d === 0 ? "text-subtle" : (k === "missed") === d < 0 ? "text-ok" : "text-high")}>
                  {d > 0 ? "+" : ""}
                  {d} vs 9 Dec
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </Widget>
  );
}
