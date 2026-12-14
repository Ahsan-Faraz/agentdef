import Link from "next/link";
import { Logo } from "@/components/logo";
import { siteConfig } from "@/lib/site-config";

const cols = [
  { title: "Product", links: [["Surfaces", "#surfaces"], ["Method", "#method"], ["Red team", "#redteam"], ["Guardrails", "#guardrails"]] },
  { title: "Console", links: [["Overview", "/dashboard"], ["Detections", "/dashboard/detections"], ["Response", "/dashboard/response"], ["Coverage", "/dashboard/coverage"]] },
  { title: "Company", links: [["Book a demo", "#demo"], ["Security", "#guardrails"], ["Contact", "#demo"]] },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-12 px-5 py-16 sm:px-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo />
          <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-muted">{siteConfig.tagline}. It investigates before it acts, and it shows its work.</p>
        </div>
        {cols.map((c) => (
          <div key={c.title} className="md:col-span-2">
            <p className="eyebrow">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="uline text-[14.5px] text-muted transition-colors hover:text-fg">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-6 font-mono text-[11px] text-subtle sm:px-8">
        <span>© 2026 {siteConfig.name}. Demo data from lab runs.</span>
        <span className="flex items-center gap-2">
          <span className="beat size-1.5 rounded-full bg-ok" />
          All systems watching
        </span>
      </div>
    </footer>
  );
}
