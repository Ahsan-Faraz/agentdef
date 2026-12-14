import Link from "next/link";
import { Logo } from "@/components/logo";
import { siteConfig } from "@/lib/site-config";

const columns = [
  { title: "Product", links: ["Network sensor", "Agent investigation", "Router response", "Lab campaigns", "Console"] },
  { title: "Docs", links: ["Deployment guide", "aegis.yaml reference", "Detection rules", "Changelog"] },
  { title: "Company", links: ["About", "Security", "Careers", "Contact"] },
];

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid grid-cols-[minmax(0,1fr)] max-w-[1320px] gap-12 px-6 py-16 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <Logo />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">{siteConfig.description}</p>
        </div>
        {columns.map((col) => (
          <div key={col.title} className="lg:col-span-2">
            <p className="font-mono text-[11px] tracking-wide text-subtle uppercase">{col.title}</p>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l}>
                  <Link href="#" className="text-sm text-muted transition-colors hover:text-fg">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-6 py-5 font-mono text-[11px] text-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {siteConfig.name}</p>
          <p className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-ok" /> sensor fleet healthy · last campaign 10 Dec
          </p>
          <div className="flex gap-5">
            <Link href="#" className="hover:text-fg">Privacy</Link>
            <Link href="#" className="hover:text-fg">Terms</Link>
            <Link href="#" className="hover:text-fg">DPA</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
