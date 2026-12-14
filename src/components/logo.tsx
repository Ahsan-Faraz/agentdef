import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

export function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`${className} text-fg`} aria-hidden>
      <path d="M16 3 5 7.5v7.3c0 6.8 4.6 12.2 11 14.2 6.4-2 11-7.4 11-14.2V7.5L16 3Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 9v14" stroke="var(--color-brand)" strokeWidth="1.8" />
      <path d="M11 13.5h10" stroke="var(--color-brand)" strokeWidth="1.8" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-medium tracking-tight text-fg">
      <LogoMark />
      <span>{siteConfig.name}</span>
    </Link>
  );
}
