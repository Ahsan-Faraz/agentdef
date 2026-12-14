"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [active, setActive] = useState("");
  const bar = useRef<HTMLDivElement>(null);

  // background after the hero edge + reading progress (written straight to the DOM)
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
        setSolid(y > 24);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    siteConfig.nav.forEach((n) => {
      const el = document.getElementById(n.href.slice(1));
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-500",
        solid || open ? "border-b border-line bg-bg/85 backdrop-blur-xl" : "border-b border-transparent",
      )}
    >
      <nav className="mx-auto grid h-16 max-w-[1360px] grid-cols-[1fr_auto] items-center px-5 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
        <Logo />
        <ul className="hidden items-center md:flex">
          {siteConfig.nav.map((item, i) => {
            const on = active === item.href.slice(1);
            return (
              <li key={item.href}>
                <a href={item.href} className={cn("group flex items-baseline gap-1.5 px-3.5 py-2 text-[14px] transition-colors duration-300", on ? "text-fg" : "text-muted hover:text-fg")}>
                  <span className={cn("font-mono text-[10px] transition-colors", on ? "text-fg" : "text-faint group-hover:text-subtle")}>0{i + 1}</span>
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center justify-end gap-2">
          <Link href="/dashboard" className="uline hidden px-2 text-[14px] text-muted transition-colors hover:text-fg sm:block">
            Console
          </Link>
          <ButtonLink href="#demo" className="hidden h-9 px-4 text-[13.5px] sm:inline-flex">
            Book a demo
          </ButtonLink>
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="relative grid size-10 place-items-center md:hidden"
          >
            <span className={cn("absolute h-px w-5 bg-fg transition-transform duration-300", open ? "rotate-45" : "-translate-y-[4px]")} />
            <span className={cn("absolute h-px w-5 bg-fg transition-transform duration-300", open ? "-rotate-45" : "translate-y-[4px]")} />
          </button>
        </div>
      </nav>
      <div className="absolute inset-x-0 bottom-[-1px] h-px">
        <div ref={bar} className="h-full origin-left bg-fg/50" style={{ transform: "scaleX(0)" }} />
      </div>

      {open && (
        <div className="h-[calc(100dvh-4rem)] border-t border-line px-5 pt-6 pb-10 md:hidden">
          <ul>
            {siteConfig.nav.map((item, i) => (
              <li key={item.href} className="swap border-b border-line" style={{ animationDelay: `${i * 50}ms` }}>
                <a href={item.href} onClick={() => setOpen(false)} className="flex items-baseline gap-3 py-5 text-3xl font-semibold tracking-[-0.03em]">
                  <span className="font-mono text-xs font-normal text-faint">0{i + 1}</span>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3">
            <ButtonLink href="#demo" className="w-full">
              Book a demo
            </ButtonLink>
            <ButtonLink href="/dashboard" variant="secondary" className="w-full">
              Open the console
            </ButtonLink>
          </div>
        </div>
      )}
    </header>
  );
}
