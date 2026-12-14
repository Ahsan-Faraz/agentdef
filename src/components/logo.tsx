import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

/** A shield cut by one horizontal line: the boundary the agent holds. */
export function LogoMark({ className = "size-[22px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-fg`} aria-hidden>
      <path d="M12 2.2 4 5.4v5.9c0 5 3.4 9 8 10.5 4.6-1.5 8-5.5 8-10.5V5.4L12 2.2Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M4 11.5h16" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 11.5V21.6" stroke="currentColor" strokeWidth="1.6" opacity=".45" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.02em] text-fg">
      <LogoMark />
      <span>{siteConfig.name}</span>
    </Link>
  );
}
