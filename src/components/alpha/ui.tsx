/**
 * Small display primitives for the Alpha Shield dashboard.
 * Side A (sensor) speaks in warm severity colours; Side B (AI) in cool verdict colours.
 */
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { assessmentInfo, ruleInfo, severityInfo, type Assessment, type RuleId, type Severity } from "@/data/alpha";
import { cn } from "@/lib/utils";

/* ---------------- Card ---------------- */

export function Widget({
  title,
  hint,
  icon: Icon,
  tone,
  action,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  hint?: string;
  icon?: React.ElementType;
  tone?: string;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("clay flex min-w-0 flex-col", className)}>
      <header className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && <Pebble icon={Icon} tone={tone} />}
          <div className="min-w-0">
            <h2 className="text-[0.9375rem] font-medium text-fg">{title}</h2>
            {hint && <p className="mt-0.5 text-xs leading-relaxed text-subtle">{hint}</p>}
          </div>
        </div>
        {action}
      </header>
      <div className={cn("flex flex-1 flex-col p-5 sm:p-6", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Soft tinted icon blob. */
export function Pebble({ icon: Icon, tone = "#5b7cfa", size = "md" }: { icon: React.ElementType; tone?: string; size?: "sm" | "md" }) {
  return (
    <span
      className={cn("clay-pebble grid shrink-0 place-items-center", size === "md" ? "size-10 rounded-[14px]" : "size-8 rounded-xl")}
      style={{ ["--tone" as string]: tone }}
    >
      <Icon className={size === "md" ? "size-[18px]" : "size-4"} strokeWidth={1.8} />
    </span>
  );
}

export function WidgetLink({ href, children = "View all" }: { href: string; children?: React.ReactNode }) {
  return (
    <Link href={href} className="clay-raised group inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs text-muted hover:text-fg">
      {children}
      <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </Link>
  );
}

/* ---------------- Big number tile (KPI strip) ---------------- */

const toneColor = { warn: "#df8740", ok: "#4ba57e", bad: "#e05252", brand: "#5b7cfa", neutral: "#a6a9af" } as const;

export function BigStat({
  label,
  hint,
  value,
  tone,
  icon,
  href,
  size = "md",
}: {
  size?: "md" | "lg";
  label: string;
  hint?: string;
  value: React.ReactNode;
  tone?: "warn" | "ok" | "bad";
  icon?: React.ElementType;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center gap-2.5">
        {icon && <Pebble icon={icon} tone={toneColor[tone ?? "brand"]} size="sm" />}
        <p className="min-w-0 text-sm leading-tight font-medium text-fg">{label}</p>
      </div>
      {hint && <p className="mt-2 text-xs text-subtle">{hint}</p>}
      <p
        className={cn(
          "mt-auto pt-6 leading-none font-extralight tracking-[-0.04em] tabular-nums",
          size === "lg" ? "text-6xl sm:text-7xl xl:text-[5.5rem]" : "text-5xl sm:text-[3.5rem]",
          tone === "warn" && "text-high",
          tone === "ok" && "text-ok",
          tone === "bad" && "text-critical",
        )}
      >
        {value}
      </p>
    </>
  );
  const cls = cn("clay flex min-w-0 flex-col", size === "lg" ? "min-h-[180px] p-5 sm:min-h-[210px] sm:p-6" : "min-h-[156px] p-5");
  return href ? (
    <Link href={href} className={cn(cls, "clay-lift")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* ---------------- Tags ---------------- */

/** Side A verdict. Hexagon, like a warning sign. */
export function SeverityTag({ severity, compact }: { severity: Severity; compact?: boolean }) {
  const s = severityInfo[severity];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap" style={{ color: s.color }}>
      <Hex color={s.color} />
      {!compact && s.label}
    </span>
  );
}

export function Hex({ color, size = 12 }: { color: string; size?: number }) {
  return (
    <svg viewBox="0 0 12 12" width={size} height={size} aria-hidden className="shrink-0">
      <path d="M6 .6 10.7 3.3v5.4L6 11.4 1.3 8.7V3.3Z" fill={color} />
    </svg>
  );
}

/** Side B verdict. Outlined chip with the AI mark. */
export function VerdictTag({ assessment }: { assessment: Assessment | null | undefined }) {
  if (!assessment)
    return <span className="inline-flex items-center gap-1 text-xs whitespace-nowrap text-subtle">Not investigated</span>;
  const a = assessmentInfo[assessment];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs whitespace-nowrap"
      style={{ color: a.color, background: `${a.color}1f`, boxShadow: `inset 0 0 0 1px ${a.color}33` }}
    >
      <Sparkles className="size-3" />
      {a.label}
    </span>
  );
}

export function RuleTag({ rule, full }: { rule: RuleId; full?: boolean }) {
  const r = ruleInfo[rule];
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span className="clay-well shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[11px] text-muted">{rule}</span>
      <span className="truncate text-sm text-fg">{full ? r.name : r.short}</span>
    </span>
  );
}

export function SideLabel({ side }: { side: "A" | "B" }) {
  return side === "A" ? (
    <span className="rounded-full bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-silver uppercase">Side A · Sensor</span>
  ) : (
    <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-brand-light uppercase">Side B · AI</span>
  );
}

/* ---------------- Donut ---------------- */

export function Donut({
  data,
  center,
  caption,
  size = 200,
  stroke = 22,
}: {
  data: { label: string; value: number; color: string }[];
  center: React.ReactNode;
  caption?: string;
  size?: number;
  stroke?: number;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const gap = data.filter((d) => d.value > 0).length > 1 ? 3 : 0;
  const segs = data.map((d, i) => ({
    ...d,
    len: (d.value / total) * c,
    start: data.slice(0, i).reduce((t, x) => t + (x.value / total) * c, 0),
  }));
  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="block w-full -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#121316" strokeWidth={stroke} />
        {segs.map((d) => (
            <circle
              key={d.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={stroke}
              strokeDasharray={`${Math.max(0, d.len - gap)} ${c}`}
              strokeDashoffset={-d.start}
              className="dot-in"
            />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[2.5rem] leading-none font-extralight tracking-[-0.03em] tabular-nums">{center}</span>
        {caption && <span className="mt-0.5 text-xs text-subtle">{caption}</span>}
      </div>
    </div>
  );
}

export function Legend({ items, className }: { items: { label: string; value?: number | string; color: string }[]; className?: string }) {
  return (
    <ul className={cn("grid gap-x-4 gap-y-2 text-xs", className)}>
      {items.map((i) => (
        <li key={i.label} className="flex min-w-0 items-center gap-2">
          <span className="size-2 shrink-0 rounded-full" style={{ background: i.color }} />
          <span className="truncate text-muted">{i.label}</span>
          {i.value !== undefined && <span className="ml-auto font-medium text-fg tabular-nums">{i.value}</span>}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- Page header ---------------- */

export function PageTitle({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-medium tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
