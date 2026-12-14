import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost";

const variants: Record<Variant, string> = {
  primary: "bg-bone text-bg hover:bg-white",
  secondary: "border border-line-strong text-fg hover:border-faint hover:bg-surface",
  ghost: "text-muted hover:text-fg",
};

/** Link styled as a button. The arrow slides on hover, nothing else moves. */
export function ButtonLink({
  href,
  variant = "primary",
  arrow = true,
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  arrow?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[14.5px] font-medium tracking-[-0.01em] transition-colors duration-300",
        variants[variant],
        className,
      )}
    >
      {children}
      {arrow && <ArrowRight className="size-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5" strokeWidth={1.8} />}
    </Link>
  );
}
