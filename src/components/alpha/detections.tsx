"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, X } from "lucide-react";
import { IdChip } from "@/components/alpha/live";
import { Kpi, KpiStrip, PageTitle, RuleTag, SeverityTag, SideLabel, VerdictTag } from "@/components/alpha/ui";
import { Dots, SplitBar } from "@/components/alpha/viz";
import { palette } from "@/lib/palette";
import { Segmented } from "@/components/dashboard/segmented";
import { assessmentInfo, ruleInfo, severityInfo, surfaces, type Alert, type Assessment } from "@/data/alpha";
import { ago, clock, useAlpha } from "@/hooks/use-alpha";
import { setSearch, useSearch } from "@/hooks/use-ui";
import { cn, formatNumber } from "@/lib/utils";

const sevFilters = ["all", "high", "medium", "low"] as const;
const sourceFilters = ["all", "network", "audit"] as const;
const PAGE = 12;
type VerdictFilter = "any" | Assessment | "none";

export function DetectionsView() {
  const s = useAlpha();
  const live = s.now !== null;
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [sev, setSev] = useState<(typeof sevFilters)[number]>("all");
  const [source, setSource] = useState<(typeof sourceFilters)[number]>("all");
  const [verdict, setVerdict] = useState<VerdictFilter>("any");
  const [page, setPage] = useState(0);
  const q = useSearch().trim().toLowerCase();
  const selectedId = params.get("alert");
  const selected = s.alerts.find((a) => a.incident_id === selectedId) ?? null;
  const highCount = s.alerts.filter((a) => a.severity === "high").length;
  const flaggedCount = s.alerts.filter((a) => a.investigation && ["suspicious", "needs_review"].includes(a.investigation.assessment)).length;
  const pendingInv = s.alerts.filter((a) => !a.investigation).length;

  const open = (a: Alert) => router.replace(`${pathname}?alert=${encodeURIComponent(a.incident_id)}`, { scroll: false });
  const close = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname]);

  const matches = (a: Alert) => !q || [a.src_ip, a.dst, a.observation, a.rule_id, ruleInfo[a.rule_id].name, ...a.asset_ids].some((f) => f.toLowerCase().includes(q));
  const rows = s.alerts.filter(
    (a) =>
      (sev === "all" || a.severity === sev) &&
      (source === "all" || ruleInfo[a.rule_id].side === source) &&
      (verdict === "any" || (verdict === "none" ? !a.investigation : a.investigation?.assessment === verdict)) &&
      matches(a),
  );
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * PAGE, current * PAGE + PAGE);
  const filter = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(0);
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <PageTitle title="Detections" description="Every alert from the sensor and audit rules, with the AI's read of it. Open one to see the evidence." />

      <KpiStrip>
        <Kpi label="Recent alerts" value={s.alerts.length} hint="across all six surfaces" figure={<SplitBar height={8} parts={(["high", "medium", "low"] as const).map((k) => ({ label: severityInfo[k].label, value: s.alerts.filter((a) => a.severity === k).length, color: severityInfo[k].color }))} />} />
        <Kpi label="High severity" value={highCount} tone={highCount ? "bad" : undefined} hint="rated high by the sensor" figure={<Dots items={s.alerts.map((a) => (a.severity === "high" ? palette.threat : palette.raise))} />} />
        <Kpi label="Suspicious or unsure" value={flaggedCount} hint="the AI's read after investigating" figure={<Dots items={s.alerts.map((a) => (a.investigation ? assessmentInfo[a.investigation.assessment].color : palette.raise))} />} />
        <Kpi label="Not investigated yet" value={pendingInv} tone={pendingInv ? "warn" : "ok"} hint="picked up on the next cycle" figure={<Dots items={s.alerts.map((a) => (a.investigation ? palette.raise : palette.wait))} />} />
      </KpiStrip>

      <Timeline alerts={rows} all={s.alerts} selected={selected?.incident_id ?? null} onOpen={open} live={live} />

      <div className="flex flex-wrap items-center gap-2">
        <Segmented label="Severity" options={sevFilters} value={sev} onChange={filter(setSev)} />
        <Segmented label="Source" options={sourceFilters} value={source} onChange={filter(setSource)} />
        <label className="relative inline-flex h-9 items-center rounded-[8px] border border-line bg-surface pr-3 pl-3 text-[12.5px] focus-within:border-faint">
          <span className="sr-only">AI verdict</span>
          <select value={verdict} onChange={(e) => filter(setVerdict)(e.target.value as VerdictFilter)} className="cursor-pointer appearance-none bg-transparent pr-5 text-fg outline-none [&>option]:bg-surface-2">
            <option value="any">Any AI verdict</option>
            {(Object.keys(assessmentInfo) as Assessment[]).map((k) => (
              <option key={k} value={k}>
                {assessmentInfo[k].label}
              </option>
            ))}
            <option value="none">Not investigated</option>
          </select>
          <ChevronRight className="pointer-events-none absolute right-2.5 size-3.5 rotate-90 text-subtle" />
        </label>
        {q && (
          <button onClick={() => setSearch("")} className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-line px-3 text-[12.5px] text-muted hover:text-fg">
            Search: <span className="max-w-[140px] truncate text-fg">{q}</span>
            <X className="size-3.5" />
          </button>
        )}
        <span className="ml-auto font-mono text-[12px] text-subtle num">
          {rows.length} of {s.alerts.length} alerts
        </span>
      </div>

      <section className="panel overflow-hidden">
        <table className="w-full table-fixed text-[14px]">
          <thead className="border-b border-line text-left font-mono text-[11.5px] tracking-wide text-subtle uppercase">
            <tr>
              <th className="w-[96px] px-4 py-3 font-normal sm:w-[120px] sm:px-6">Time</th>
              <th className="hidden w-[96px] py-3 font-normal md:table-cell">Severity</th>
              <th className="px-3 py-3 font-normal">Detection</th>
              <th className="hidden w-[28%] py-3 font-normal lg:table-cell">Source → target</th>
              <th className="hidden w-[170px] py-3 font-normal sm:table-cell">AI verdict</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody className="[&>tr+tr]:border-t [&>tr+tr]:border-line">
            {visible.map((a) => (
              <tr key={a.incident_id} onClick={() => open(a)} className={cn("cursor-pointer transition-colors hover:bg-surface-2", selected?.incident_id === a.incident_id && "bg-surface-2")}>
                <td className="px-4 py-3.5 align-top sm:px-6">
                  <span className="font-mono text-[11.5px] text-fg num">{clock(a.alerted_at, live)}</span>
                  <span className="mt-0.5 block font-mono text-[11.5px] text-faint">{ago(a.alerted_at, s.now)}</span>
                </td>
                <td className="hidden py-3.5 align-top md:table-cell">
                  <SeverityTag severity={a.severity} />
                </td>
                <td className="px-3 py-3.5 align-top">
                  <button type="button" onClick={() => open(a)} className="flex w-full min-w-0 items-center gap-2 text-left">
                    <span className="md:hidden">
                      <SeverityTag severity={a.severity} compact />
                    </span>
                    <RuleTag rule={a.rule_id} full />
                  </button>
                  <p className="mt-1 line-clamp-1 text-[12.5px] text-subtle">{a.observation}</p>
                </td>
                <td className="hidden py-3.5 align-top lg:table-cell">
                  <p className="truncate font-mono text-[11.5px] text-muted">{a.src_ip}</p>
                  <p className="truncate font-mono text-[11.5px] text-faint">→ {a.dst}</p>
                </td>
                <td className="hidden py-3.5 align-top sm:table-cell">
                  <VerdictTag assessment={a.investigation?.assessment} />
                </td>
                <td className="py-3.5 pr-3 align-top">
                  <ChevronRight className="size-4 text-faint" />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-14 text-center text-[13.5px] text-subtle">
                  No alerts match these filters{q ? ` or the search “${q}”` : ""}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {rows.length > PAGE && (
          <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-6">
            <span className="font-mono text-[12px] text-subtle num">
              {current * PAGE + 1}–{Math.min(rows.length, current * PAGE + PAGE)} of {rows.length}
            </span>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(current - 1)} disabled={current === 0} className="h-8 rounded-[8px] border border-line px-3 text-[12.5px] text-muted hover:text-fg disabled:pointer-events-none disabled:opacity-40">
                Previous
              </button>
              <span className="px-1 font-mono text-[12px] text-subtle num">
                {current + 1} / {pages}
              </span>
              <button onClick={() => setPage(current + 1)} disabled={current >= pages - 1} className="h-8 rounded-[8px] border border-line px-3 text-[12.5px] text-muted hover:text-fg disabled:pointer-events-none disabled:opacity-40">
                Next
              </button>
            </div>
          </nav>
        )}
      </section>

      <AlertDrawer alert={selected} onClose={close} live={live} />
    </div>
  );
}

/* ---------------- timeline: alerts by surface over time ---------------- */

function Timeline({ alerts, all, selected, onOpen, live }: { alerts: Alert[]; all: Alert[]; selected: string | null; onOpen: (a: Alert) => void; live: boolean }) {
  const times = all.map((a) => Date.parse(a.alerted_at));
  const t1 = Math.max(...times);
  const t0 = Math.min(...times, t1 - 20 * 60_000);
  const span = Math.max(60_000, t1 - t0);
  const x = (iso: string) => `${3 + ((Date.parse(iso) - t0) / span) * 94}%`;
  const shown = new Set(alerts.map((a) => a.incident_id));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((p) => t0 + p * span);
  const fmt = (ms: number) => clock(new Date(ms).toISOString(), live, false);

  return (
    <section className="panel px-5 pt-4 pb-3 sm:px-6" aria-label="Detections over time by surface">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Timeline</h2>
        <p className="font-mono text-[11.5px] text-subtle">each mark is one alert · click to open</p>
      </div>
      <div className="mt-3">
        {surfaces.map((sf) => {
          const lane = all.filter((a) => ruleInfo[a.rule_id].surface === sf);
          return (
            <div key={sf} className="grid grid-cols-[84px_minmax(0,1fr)] items-center border-t border-line sm:grid-cols-[110px_minmax(0,1fr)]">
              <span className="py-2 text-[12px] text-muted">{sf}</span>
              <div className="relative h-8">
                {lane.map((a) => {
                  const on = shown.has(a.incident_id);
                  const sel = selected === a.incident_id;
                  return (
                    <button
                      key={a.incident_id}
                      onClick={() => onOpen(a)}
                      title={`${clock(a.alerted_at, live, false)} · ${ruleInfo[a.rule_id].name} · ${a.src_ip}`}
                      aria-label={`${ruleInfo[a.rule_id].name} from ${a.src_ip}`}
                      className={cn("absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[3px] transition-[opacity,transform] duration-300 hover:scale-125", sel ? "size-4 ring-2 ring-fg ring-offset-2 ring-offset-surface" : "size-3", !on && "opacity-15")}
                      style={{ left: x(a.alerted_at), background: severityInfo[a.severity].color }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
        <div className="grid grid-cols-[84px_minmax(0,1fr)] border-t border-line sm:grid-cols-[110px_minmax(0,1fr)]">
          <span />
          <div className="relative h-6">
            {ticks.map((t, i) => (
              <span key={i} className="absolute top-1.5 -translate-x-1/2 font-mono text-[11.5px] text-faint" style={{ left: `${3 + (i / 4) * 94}%` }}>
                {fmt(t)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- detail drawer ---------------- */

function AlertDrawer({ alert, onClose, live }: { alert: Alert | null; onClose: () => void; live: boolean }) {
  useEffect(() => {
    if (!alert) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [alert, onClose]);

  return (
    <>
      <div aria-hidden onClick={onClose} className={cn("fixed inset-0 z-40 bg-black/70 transition-opacity duration-300", alert ? "opacity-100" : "pointer-events-none opacity-0")} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Alert detail"
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full max-w-[640px] flex-col border-l border-line bg-surface transition-transform duration-500 ease-[var(--ease-out-quint)]",
          alert ? "translate-x-0" : "translate-x-full",
        )}
      >
        {alert && <AlertDetail key={alert.incident_id} alert={alert} onClose={onClose} live={live} />}
      </aside>
    </>
  );
}

function AlertDetail({ alert: a, onClose, live }: { alert: Alert; onClose: () => void; live: boolean }) {
  const inv = a.investigation;
  return (
    <>
      <header className="flex items-start gap-3 border-b border-line px-5 py-5 sm:px-7">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <SeverityTag severity={a.severity} />
            <span className="font-mono text-[12px] text-subtle">{clock(a.alerted_at, live)}</span>
            <span className="font-mono text-[12px] text-faint">{ruleInfo[a.rule_id].surface}</span>
          </div>
          <h2 className="mt-2.5 text-[22px] leading-tight font-bold tracking-[-0.03em]">{ruleInfo[a.rule_id].name}</h2>
          <p className="mt-1 font-mono text-[11.5px] text-subtle">
            {a.src_ip} → {a.dst}
          </p>
        </div>
        <button onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-[8px] border border-line text-muted hover:text-fg" aria-label="Close detail">
          <X className="size-4" />
        </button>
      </header>

      <div className="flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7" data-lenis-prevent>
        {/* observation: untrusted text, rendered as text */}
        <section className="swap">
          <p className="eyebrow mb-2.5">What the sensor saw</p>
          <p className="well p-4 font-mono text-[11.5px] leading-relaxed break-words whitespace-pre-wrap text-muted">{a.observation}</p>
        </section>

        {/* two verdicts, side by side */}
        <section className="swap grid gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-2" style={{ animationDelay: "80ms" }}>
          <div className="bg-surface p-4">
            <SideLabel side="A" />
            <div className="mt-3 flex items-center gap-2">
              <SeverityTag severity={a.severity} />
              <span className="text-[12px] text-subtle">{a.confidence} confidence</span>
            </div>
            <div className="mt-2">
              <RuleTag rule={a.rule_id} />
            </div>
            {a.signature && (
              <p className="mt-3 text-[12px] leading-relaxed text-muted">
                <span className="text-fg">{a.signature.msg}</span>
                <br />
                <span className="font-mono text-[11.5px] text-subtle">
                  SID {a.signature.sid} · rev {a.signature.rev} · {a.signature.classtype} · ET {a.signature.et_severity}
                </span>
              </p>
            )}
          </div>
          <div className="bg-surface-2 p-4">
            <SideLabel side="B" />
            {inv ? (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <VerdictTag assessment={inv.assessment} />
                  <span className="text-[12px] text-subtle">{inv.confidence} confidence</span>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-[12px]">
                  <div>
                    <dt className="text-subtle">Model</dt>
                    <dd className="mt-0.5 text-fg capitalize">{inv.provider}</dd>
                  </div>
                  <div>
                    <dt className="text-subtle">Tokens</dt>
                    <dd className="mt-0.5 text-fg num">{inv.tokens ? formatNumber(inv.tokens) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-subtle">Took</dt>
                    <dd className="mt-0.5 text-fg num">{inv.seconds} s</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="mt-3 text-[12.5px] text-muted">Not investigated yet. The AI picks up new incidents on its next cycle.</p>
            )}
          </div>
        </section>

        {a.signature && !a.signature.may_block && (
          <p className="flex gap-3 rounded-[10px] border border-line px-4 py-3 text-[12.5px] text-muted">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-faint" />
            Recorded but not blocked: ET rates this signature {a.signature.et_severity}, so it is record-only.
          </p>
        )}

        {a.response && a.response.outcome !== "recorded" && <ResponseTimeline r={a.response} />}

        {inv && (
          <>
            <InvSection n="01" title="What was observed">
              <ul className="space-y-4">
                {inv.observed_facts.map((f) => (
                  <li key={f.claim} className="text-[14.5px] leading-relaxed text-fg">
                    {f.claim}
                    <span className="mt-1.5 flex flex-wrap gap-1.5">
                      {f.evidence_ids.map((id) => (
                        <IdChip key={id} id={id} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </InvSection>
            <InvSection n="02" title="What might explain it">
              <Bullets items={inv.hypotheses} italic />
            </InvSection>
            <InvSection n="03" title="What is unknown">
              <Bullets items={inv.unknowns} italic />
            </InvSection>
            <InvSection n="04" title="What to do">
              <Bullets items={inv.recommended_actions} />
            </InvSection>
            <InvSection n="05" title={`How the AI investigated · ${inv.tool_trace.length} read-only steps`}>
              <ol className="relative ml-1 border-l border-line-strong">
                {inv.tool_trace.map((t, i) => (
                  <li key={i} className="relative pb-4 pl-5 last:pb-0">
                    <span className="absolute top-[6px] -left-[4.5px] size-2 rounded-full border border-fg bg-surface" />
                    <p className="font-mono text-[11.5px] text-fg">
                      {t.tool}
                      <span className="text-subtle">({t.args})</span>
                    </p>
                    <p className="text-[13px] text-muted">{t.outcome}</p>
                  </li>
                ))}
              </ol>
            </InvSection>
          </>
        )}

        <section className="flex flex-wrap gap-x-6 gap-y-3 border-t border-line pt-5 text-[12px] text-subtle">
          <span className="flex min-w-0 items-center gap-2">
            Incident <IdChip id={a.incident_id} />
          </span>
          <span className="flex min-w-0 items-center gap-2">
            Evidence <IdChip id={a.evidence_id} />
          </span>
        </section>
      </div>
    </>
  );
}

function ResponseTimeline({ r }: { r: NonNullable<Alert["response"]> }) {
  const end = Math.max(5, (r.enforced_s ?? r.requested_s) * 1.15);
  const steps = [
    { label: "Detected", t: 0, done: true, c: "bg-threat" },
    { label: r.outcome === "pending" ? "Held for approval" : "Block requested", t: r.requested_s, done: true, c: r.outcome === "pending" ? "bg-wait" : "bg-fg" },
    { label: "Router enforced", t: r.enforced_s, done: r.enforced_s !== null, c: "bg-ok" },
  ];
  return (
    <section>
      <p className="eyebrow mb-4">Response</p>
      <div className="relative mx-2 h-px bg-line-strong">
        <span className="grow-x absolute inset-y-0 left-0 bg-fg" style={{ width: `${((r.enforced_s ?? r.requested_s) / end) * 100}%` }} />
        {steps.map((st) => (
          <span key={st.label} className="absolute top-0" style={{ left: `${((st.t ?? end) / end) * 100}%` }}>
            <span className={cn("absolute -top-[5px] -left-[5px] size-[11px] rounded-full border-2 border-surface", st.done ? st.c : "bg-raise")} />
          </span>
        ))}
      </div>
      <ol className="mt-5 grid grid-cols-3 gap-2">
        {steps.map((st) => (
          <li key={st.label}>
            <p className={cn("text-[12.5px]", st.done ? "text-fg" : "text-subtle")}>{st.label}</p>
            <p className="font-mono text-[12px] text-subtle num">{st.t !== null ? `${st.t.toFixed(1)} s` : "waiting"}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function InvSection({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section>
      <p className="eyebrow mb-3 flex gap-2.5">
        <span className="text-fg">{n}</span>
        {title}
      </p>
      {children}
    </section>
  );
}

function Bullets({ items, italic }: { items: string[]; italic?: boolean }) {
  return (
    <ul className="space-y-2">
      {items.map((t) => (
        <li key={t} className={cn("flex gap-3 text-[14.5px] leading-relaxed", italic ? "text-muted italic" : "text-fg")}>
          <span className="mt-[11px] h-px w-2.5 shrink-0 bg-faint" />
          {t}
        </li>
      ))}
    </ul>
  );
}
