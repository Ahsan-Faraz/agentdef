/**
 * Display primitives for the console. Hairlines, not cards with shadows.
 * Colour carries meaning only: threat, ok, wait. The agent speaks in bone.
 */
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { assessmentInfo, ruleInfo, severityInfo, type Assessment, type RuleId, type Severity } from "@/data/alpha";
import { cn } from "@/lib/utils";

/* ---------------- panel ---------------- */

export function Widget({
  title,
  hint,
  action,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("panel flex min-w-0 flex-col", className)}>
      <header className="flex items-start justify-between gap-3 px-5 pt-4 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-fg">{title}</h2>
          {hint && <p className="mt-0.5 text-[12.5px] leading-relaxed text-subtle">{hint}</p>}
        </div>
        {action}
      </header>
      <div className={cn("flex flex-1 flex-col px-5 pt-4 pb-5 sm:px-6", bodyClassName)}>{children}</div>
    </section>
  );
}

export function WidgetLink({ href, children = "View all" }: { href: string; children?: React.ReactNode }) {
  return (
    <Link href={href} className="group inline-flex shrink-0 items-center gap-1 pt-0.5 text-[12.5px] text-muted transition-colors hover:text-fg">
      {children}
      <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </Link>
  );
}

/* ---------------- page header ---------------- */

export function PageTitle({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-1">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-none font-bold tracking-[-0.035em]">{title}</h1>
        <p className="mt-2 text-[14px] text-muted">{description}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/* ---------------- KPI strip: one panel, cells split by hairlines ---------------- */

export function KpiStrip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("panel grid grid-cols-2 overflow-hidden xl:grid-cols-4 [&>*]:border-line max-xl:[&>*:nth-child(-n+2)]:border-b [&>*:nth-child(odd)]:border-r xl:[&>*:not(:last-child)]:border-r", className)}>{children}</div>;
}

const toneText = { warn: "text-wait", ok: "text-ok", bad: "text-threat" } as const;

export function Kpi({
  label,
  value,
  unit,
  hint,
  tone,
  href,
  figure,
}: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  hint?: React.ReactNode;
  tone?: "warn" | "ok" | "bad";
  href?: string;
  figure?: React.ReactNode;
}) {
  const body = (
    <>
      <p className="flex items-center justify-between gap-2 text-[13px] text-muted">
        {label}
        {href && <ArrowUpRight className="size-3.5 text-faint transition-colors group-hover:text-fg" />}
      </p>
      <p className={cn("mt-3 text-[clamp(2.4rem,4vw,3.4rem)] leading-none font-bold tracking-[-0.05em] num", tone && toneText[tone])}>
        {value}
        {unit && <span className="ml-1 text-[0.42em] font-normal tracking-normal text-subtle">{unit}</span>}
      </p>
      {hint && <p className="mt-2 text-[12px] text-subtle">{hint}</p>}
      {figure && <div className="mt-auto pt-4">{figure}</div>}
    </>
  );
  const cls = "group flex min-w-0 flex-col p-5 sm:p-6 min-h-[188px]";
  return href ? (
    <Link href={href} className={cn(cls, "transition-colors hover:bg-surface-2")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* Compact stat used inside panels. */
export function Stat({ label, value, tone, small }: { label: string; value: React.ReactNode; tone?: string; small?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11.5px] text-subtle">{label}</dt>
      <dd className={cn("mt-1 truncate num", small ? "text-[14px] capitalize" : "text-[26px] leading-none font-bold tracking-[-0.04em]", tone ?? "text-fg")}>{value}</dd>
    </div>
  );
}

/* ---------------- tags ---------------- */

/** Sensor severity: a filled square, the colour of the warning. */
export function SeverityTag({ severity, compact }: { severity: Severity; compact?: boolean }) {
  const s = severityInfo[severity];
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap" style={{ color: s.color }}>
      <span className="size-2 shrink-0 rounded-[2px]" style={{ background: s.color }} />
      {!compact && s.label}
    </span>
  );
}

/** The AI's verdict: outlined, in the agent's voice. */
export function VerdictTag({ assessment }: { assessment: Assessment | null | undefined }) {
  if (!assessment) return <span className="font-mono text-[11.5px] whitespace-nowrap text-faint">not investigated</span>;
  const a = assessmentInfo[assessment];
  const solid = assessment === "suspicious";
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-[3px] text-[11.5px] font-medium whitespace-nowrap"
      style={solid ? { background: a.color, color: "#0a0a0b" } : { color: a.color, boxShadow: `inset 0 0 0 1px ${a.color}66` }}
    >
      {a.label}
    </span>
  );
}

export function RuleTag({ rule, full }: { rule: RuleId; full?: boolean }) {
  const r = ruleInfo[rule];
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <span className="shrink-0 font-mono text-[11.5px] text-subtle">{rule}</span>
      <span className="truncate text-[14px] text-fg">{full ? r.name : r.short}</span>
    </span>
  );
}

export function SideLabel({ side }: { side: "A" | "B" }) {
  return <p className="eyebrow">{side === "A" ? "Side A · sensor" : "Side B · agent"}</p>;
}

export function Legend({ items, className }: { items: { label: string; value?: number | string; color: string }[]; className?: string }) {
  return (
    <ul className={cn("grid gap-x-5 gap-y-2 text-[12.5px]", className)}>
      {items.map((i) => (
        <li key={i.label} className="flex min-w-0 items-center gap-2">
          <span className="size-2 shrink-0 rounded-[2px]" style={{ background: i.color }} />
          <span className="truncate text-muted">{i.label}</span>
          {i.value !== undefined && <span className="ml-auto pl-2 font-medium text-fg num">{i.value}</span>}
        </li>
      ))}
    </ul>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-10 text-center text-[13.5px] text-subtle">{children}</p>;
}
