import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("glass-card rounded-xl", className)}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  icon,
  action,
  className,
}: {
  title: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3", className)}>
      <div className="flex items-center gap-2 text-sm font-medium text-fg">
        {icon && <span className="text-muted">{icon}</span>}
        {title}
      </div>
      {action}
    </div>
  );
}
