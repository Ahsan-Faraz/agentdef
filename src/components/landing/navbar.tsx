"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [active, setActive] = useState("");
  const bar = useRef<HTMLDivElement>(null);
  const lastY = useRef(0);

  // scroll progress (written to the DOM directly) + hide on scroll down on phones
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
        const delta = y - lastY.current;
        if (Math.abs(delta) > 6) {
          setHidden(delta > 0 && y > 120);
          lastY.current = y;
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // which section is under the reading line
  useEffect(() => {
    const ids = siteConfig.nav.map((n) => n.href.slice(1));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b border-border bg-bg/80 backdrop-blur-md transition-transform duration-300 ease-out md:translate-y-0",
        hidden && !open && "max-md:-translate-y-full",
      )}
    >
      <nav className="mx-auto flex h-14 max-w-[1320px] items-center justify-between px-6">
        <Logo />
        <ul className="hidden items-center gap-1 md:flex">
          {siteConfig.nav.map((item, i) => {
            const on = active === item.href.slice(1);
            return (
              <li key={item.href}>
                <a
                  href={item.href}
                  className={cn("flex items-baseline gap-2 px-3 py-2 text-sm transition-colors", on ? "text-fg" : "text-muted hover:text-fg")}
                >
                  <span className={cn("font-mono text-[10px] tabular-nums", on ? "text-brand-light" : "text-subtle")}>0{i + 1}</span>
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-1">
          <ButtonLink href="/dashboard" variant="ghost" className="hidden sm:inline-flex">
            Sign in
          </ButtonLink>
          <ButtonLink href="/dashboard" className="rounded-md px-3.5 py-1.5 sm:px-4 sm:py-2">
            Book a demo <ArrowUpRight className="size-4" />
          </ButtonLink>
          <button
            onClick={() => setOpen((o) => !o)}
            className="ml-1 grid size-10 place-items-center text-muted hover:text-fg md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>
      <div className={cn("grid transition-[grid-template-rows] duration-300 md:hidden", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <ul className="overflow-hidden">
          {siteConfig.nav.map((item, i) => (
            <li key={item.href} className="border-t border-border">
              <a href={item.href} onClick={() => setOpen(false)} className="flex items-baseline gap-3 px-6 py-4 text-base text-muted hover:text-fg">
                <span className="font-mono text-[11px] text-subtle">0{i + 1}</span>
                {item.label}
              </a>
            </li>
          ))}
          <li className="border-t border-border">
            <a href="/dashboard" className="block px-6 py-4 text-base text-muted hover:text-fg">
              Sign in
            </a>
          </li>
        </ul>
      </div>
      <div ref={bar} aria-hidden className="absolute bottom-[-1px] left-0 h-px w-full origin-left scale-x-0 bg-brand" />
    </header>
  );
}
