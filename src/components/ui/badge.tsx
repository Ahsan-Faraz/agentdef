import { cn } from "@/lib/utils";
import type { DetectionStatus, Severity } from "@/types";

const severityStyles: Record<Severity, string> = {
  critical: "bg-critical/15 text-critical ring-critical/30",
  high: "bg-high/15 text-high ring-high/30",
  medium: "bg-medium/15 text-medium ring-medium/30",
  low: "bg-low/15 text-low ring-low/30",
};

const statusStyles: Record<DetectionStatus, string> = {
  blocked: "bg-brand/10 text-brand ring-brand/25",
  quarantined: "bg-slate/15 text-silver ring-slate/30",
  investigating: "bg-medium/15 text-medium ring-medium/30",
  allowed: "bg-subtle/20 text-muted ring-subtle/30",
};

const base = "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset";

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={cn(base, severityStyles[severity])}>
      <span className="size-1.5 rounded-full bg-current" />
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: DetectionStatus }) {
  return <span className={cn(base, statusStyles[status])}>{status}</span>;
}

export function Pill({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface px-3 py-1 text-xs text-muted",
        className,
      )}
      {...props}
    />
  );
}
