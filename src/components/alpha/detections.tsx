"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Ban, Check, ChevronRight, Clock, Cpu, FileSearch, HelpCircle, Lightbulb, ListChecks, ShieldAlert, X } from "lucide-react";
import { IdChip } from "@/components/alpha/live";
import { PageTitle, RuleTag, SeverityTag, SideLabel, VerdictTag } from "@/components/alpha/ui";
import { Segmented } from "@/components/dashboard/segmented";
import { assessmentInfo, ruleInfo, type Alert, type Assessment } from "@/data/alpha";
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

  const open = (a: Alert) => router.replace(`${pathname}?alert=${encodeURIComponent(a.incident_id)}`, { scroll: false });
  const close = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname]);

  const matches = (a: Alert) =>
    !q ||
    [a.src_ip, a.dst, a.observation, a.rule_id, ruleInfo[a.rule_id].name, ...a.asset_ids].some((f) => f.toLowerCase().includes(q));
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

      <div className="flex flex-wrap items-center gap-2">
        <Segmented options={sevFilters} value={sev} onChange={filter(setSev)} />
        <Segmented options={sourceFilters} value={source} onChange={filter(setSource)} />
        <label className="clay-well relative inline-flex h-[38px] items-center rounded-full pr-3 pl-4 text-xs text-muted focus-within:shadow-[inset_0_0_0_1.5px_rgb(91_124_250/0.6)]">
          <span className="sr-only">AI verdict</span>
          <select
            value={verdict}
            onChange={(e) => filter(setVerdict)(e.target.value as VerdictFilter)}
            className="cursor-pointer appearance-none bg-transparent pr-5 text-fg outline-none [&>option]:bg-[#18191d]"
          >
            <option value="any">Any AI verdict</option>
            {(Object.keys(assessmentInfo) as Assessment[]).map((k) => (
              <option key={k} value={k}>
                {assessmentInfo[k].label}
              </option>
            ))}
            <option value="none">Not investigated</option>
          </select>
          <ChevronRight className="pointer-events-none absolute right-3 size-3.5 rotate-90 text-subtle" />
        </label>
        {q && (
          <button onClick={() => setSearch("")} className="clay-raised inline-flex h-[38px] items-center gap-2 rounded-full px-4 text-xs text-muted hover:text-fg">
            Search: <span className="max-w-[140px] truncate text-fg">{q}</span>
            <X className="size-3.5" />
          </button>
        )}
        <span className="ml-auto text-xs text-subtle tabular-nums">
          {rows.length} of {s.alerts.length} alerts
        </span>
      </div>

      <section className="clay overflow-hidden">
        <table className="w-full table-fixed text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="w-[92px] px-4 pt-5 pb-3 font-normal sm:w-[118px] sm:px-6">Time</th>
              <th className="hidden w-[96px] py-3 font-normal md:table-cell">Severity</th>
              <th className="px-3 py-3 font-normal">Detection</th>
              <th className="hidden w-[30%] py-3 font-normal lg:table-cell">Source → target</th>
              <th className="hidden w-[170px] py-3 font-normal sm:table-cell">AI verdict</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody className="[&>tr]:border-t [&>tr]:border-white/[0.05]">
            {visible.map((a) => (
              <tr
                key={a.incident_id}
                onClick={() => open(a)}
                className={cn("cursor-pointer transition-colors hover:bg-white/[0.025]", selected?.incident_id === a.incident_id && "bg-brand/[0.08]")}
              >
                <td className="px-4 py-3.5 align-top sm:px-6">
                  <span className="font-mono text-xs text-fg tabular-nums">{clock(a.alerted_at, live)}</span>
                  <span className="mt-0.5 block text-xs text-subtle">{ago(a.alerted_at, s.now)}</span>
                </td>
                <td className="hidden py-3 align-top md:table-cell">
                  <SeverityTag severity={a.severity} />
                </td>
                <td className="px-3 py-3 align-top">
                  <button type="button" onClick={() => open(a)} className="flex w-full min-w-0 items-center gap-2 text-left">
                    <span className="md:hidden">
                      <SeverityTag severity={a.severity} compact />
                    </span>
                    <RuleTag rule={a.rule_id} full />
                  </button>
                  <p className="mt-1 line-clamp-1 text-xs text-subtle">{a.observation}</p>
                </td>
                <td className="hidden py-3 align-top lg:table-cell">
                  <p className="truncate font-mono text-xs text-muted">{a.src_ip}</p>
                  <p className="truncate font-mono text-xs text-subtle">→ {a.dst}</p>
                </td>
                <td className="hidden py-3 align-top sm:table-cell">
                  <VerdictTag assessment={a.investigation?.assessment} />
                </td>
                <td className="py-3 pr-3 align-top">
                  <ChevronRight className="size-4 text-subtle" />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-sm text-subtle">
                  No alerts match these filters{q ? ` or the search “${q}”` : ""}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {rows.length > PAGE && (
          <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t border-white/[0.05] px-4 py-3 sm:px-6">
            <span className="text-xs text-subtle tabular-nums">
              {current * PAGE + 1}–{Math.min(rows.length, current * PAGE + PAGE)} of {rows.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(current - 1)}
                disabled={current === 0}
                className="clay-raised h-9 rounded-full px-4 text-xs text-muted hover:text-fg disabled:pointer-events-none disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-1 text-xs text-subtle tabular-nums">
                {current + 1} / {pages}
              </span>
              <button
                onClick={() => setPage(current + 1)}
                disabled={current >= pages - 1}
                className="clay-raised h-9 rounded-full px-4 text-xs text-muted hover:text-fg disabled:pointer-events-none disabled:opacity-40"
              >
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

/* ---------------- Detail drawer ---------------- */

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
      <div
        aria-hidden
        onClick={onClose}
        className={cn("fixed inset-0 z-40 bg-black/60 transition-opacity duration-300", alert ? "opacity-100" : "pointer-events-none opacity-0")}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Alert detail"
        className={cn(
          "clay fixed inset-y-0 right-0 z-50 flex w-full max-w-[620px] flex-col !rounded-none transition-transform duration-300 ease-[cubic-bezier(.2,.7,.2,1)] sm:inset-y-3 sm:right-3 sm:!rounded-3xl",
          alert ? "translate-x-0" : "translate-x-[calc(100%+1rem)]",
        )}
      >
        {alert && <AlertDetail alert={alert} onClose={onClose} live={live} />}
      </aside>
    </>
  );
}

function AlertDetail({ alert: a, onClose, live }: { alert: Alert; onClose: () => void; live: boolean }) {
  const inv = a.investigation;
  return (
    <>
      <header className="flex items-start gap-3 px-5 pt-5 pb-4 sm:px-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <SeverityTag severity={a.severity} />
            <span className="text-xs text-subtle">·</span>
            <span className="font-mono text-xs text-muted">{clock(a.alerted_at, live)}</span>
          </div>
          <h2 className="mt-2 text-lg font-medium">{ruleInfo[a.rule_id].name}</h2>
          <p className="mt-0.5 font-mono text-xs text-subtle">
            {a.src_ip} → {a.dst}
          </p>
        </div>
        <button onClick={onClose} className="clay-raised grid size-10 shrink-0 place-items-center rounded-full text-muted hover:text-fg" aria-label="Close detail">
          <X className="size-4" />
        </button>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
        {/* observation: untrusted text, rendered as text */}
        <section>
          <h3 className="text-xs font-medium tracking-wide text-subtle uppercase">What the sensor saw</h3>
          <p className="clay-well mt-2 rounded-2xl p-4 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap text-silver">{a.observation}</p>
        </section>

        {/* two verdicts */}
        <section className="grid gap-3 sm:grid-cols-2">
          <div className="clay-raised rounded-2xl p-4">
            <SideLabel side="A" />
            <div className="mt-3 flex items-center gap-2">
              <SeverityTag severity={a.severity} />
              <span className="text-xs text-subtle">severity · {a.confidence} confidence</span>
            </div>
            <div className="mt-2">
              <RuleTag rule={a.rule_id} />
            </div>
            {a.signature && (
              <p className="mt-3 text-xs leading-relaxed text-muted">
                <span className="text-fg">{a.signature.msg}</span>
                <br />
                SID {a.signature.sid} · rev {a.signature.rev} · {a.signature.classtype} · ET {a.signature.et_severity}
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-brand/[0.08] p-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),inset_0_0_0_1px_rgb(91_124_250/0.22)]">
            <SideLabel side="B" />
            {inv ? (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <VerdictTag assessment={inv.assessment} />
                  <span className="text-xs text-subtle">{inv.confidence} confidence</span>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <dt className="text-subtle">Model</dt>
                    <dd className="mt-0.5 text-fg capitalize">{inv.provider}</dd>
                  </div>
                  <div>
                    <dt className="text-subtle">Tokens</dt>
                    <dd className="mt-0.5 text-fg tabular-nums">{inv.tokens ? formatNumber(inv.tokens) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-subtle">Took</dt>
                    <dd className="mt-0.5 text-fg tabular-nums">{inv.seconds} s</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="mt-3 text-xs text-muted">Not investigated yet. The AI picks up new incidents on its next cycle.</p>
            )}
          </div>
        </section>

        {a.signature && !a.signature.may_block && (
          <p className="clay-well flex gap-2 rounded-2xl p-3.5 text-xs text-muted">
            <HelpCircle className="mt-px size-4 shrink-0 text-subtle" />
            Recorded but not blocked: ET rates this signature {a.signature.et_severity}, so it is record-only.
          </p>
        )}

        {a.response && a.response.outcome !== "recorded" && <ResponseTimeline r={a.response} />}

        {inv && (
          <>
            <InvSection icon={FileSearch} title="What was observed">
              <ul className="space-y-3">
                {inv.observed_facts.map((f) => (
                  <li key={f.claim} className="text-sm leading-relaxed text-fg">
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
            <InvSection icon={Lightbulb} title="What might explain it">
              <Bullets items={inv.hypotheses} />
            </InvSection>
            <InvSection icon={HelpCircle} title="What is unknown">
              <Bullets items={inv.unknowns} />
            </InvSection>
            <InvSection icon={ListChecks} title="What to do">
              <Bullets items={inv.recommended_actions} />
            </InvSection>
            <InvSection icon={Cpu} title={`How the AI investigated · ${inv.tool_trace.length} read-only steps`}>
              <ol className="relative space-y-3 border-l border-white/[0.1] pl-5">
                {inv.tool_trace.map((t, i) => (
                  <li key={i} className="relative">
                    <span className="absolute top-1.5 -left-[24.5px] size-2 rounded-full border border-brand bg-[#18191d]" />
                    <p className="font-mono text-xs text-fg">
                      {t.tool}
                      <span className="text-subtle">({t.args})</span>
                    </p>
                    <p className="text-xs text-muted">{t.outcome}</p>
                  </li>
                ))}
              </ol>
            </InvSection>
          </>
        )}

        <section className="clay-well flex flex-wrap gap-x-6 gap-y-3 rounded-2xl p-4 text-xs text-subtle">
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
  const steps = [
    { label: "Detected", t: "0.0 s", icon: ShieldAlert, done: true },
    { label: r.outcome === "pending" ? "Held for approval" : "Block requested", t: `${r.requested_s.toFixed(1)} s`, icon: r.outcome === "pending" ? Clock : Ban, done: true },
    { label: "Router enforced", t: r.enforced_s !== null ? `${r.enforced_s.toFixed(1)} s` : "waiting", icon: Check, done: r.enforced_s !== null },
  ];
  return (
    <section>
      <h3 className="text-xs font-medium tracking-wide text-subtle uppercase">Response</h3>
      <ol className="mt-3 grid grid-cols-3 gap-2">
        {steps.map((st, i) => (
          <li key={st.label} className="relative">
            {i > 0 && <span className={cn("absolute top-[18px] right-1/2 left-[-50%] h-px", st.done ? "bg-brand" : "bg-white/[0.12]")} />}
            <span
              className={cn(
                "relative mx-auto grid size-9 place-items-center rounded-full border",
                st.done ? "border-transparent clay-pebble" : "border-white/[0.12] bg-[#18191d] text-subtle",
              )}
            >
              <st.icon className="size-3.5" />
            </span>
            <p className="mt-2 text-center text-xs text-fg">{st.label}</p>
            <p className="text-center font-mono text-xs text-subtle">{st.t}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function InvSection({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2.5 flex items-center gap-2 text-xs font-medium tracking-wide text-brand-light uppercase">
        <Icon className="size-3.5" />
        {title}
      </h3>
      {children}
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((t) => (
        <li key={t} className="flex gap-2.5 text-sm leading-relaxed text-fg">
          <span className="mt-2 size-1 shrink-0 rounded-full bg-muted" />
          {t}
        </li>
      ))}
    </ul>
  );
}
