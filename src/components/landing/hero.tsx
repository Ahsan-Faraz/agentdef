"use client";

import { useRef } from "react";
import { Globe } from "@/components/landing/globe";
import { useScene } from "@/components/landing/scene";
import { In, Words } from "@/components/shared/in";
import { ButtonLink } from "@/components/ui/button";

/**
 * Pinned hero. At rest: the headline over a dark horizon (the top of the globe).
 * Scrolling lifts the horizon into a whole globe where alerts are caught and resolved.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const anchor = useRef<HTMLDivElement>(null);
  useScene(ref, (p) => {
    progress.current = p;
  });

  return (
    <section ref={ref} className="relative h-[240vh]">
      <div className="sticky top-0 flex h-[100svh] min-h-[620px] flex-col overflow-hidden pt-24 sm:pt-28">
        <Globe progress={progress} anchor={anchor} className="absolute inset-0" />

        {/* headline: leaves as the globe rises */}
        <div
          className="relative mx-auto w-full max-w-[1440px] px-5 will-change-transform sm:px-8"
          style={{ transform: "translate3d(0, calc(var(--p, 0) * -260px), 0)", opacity: "calc(1 - var(--p, 0) * 3.2)" }}
        >
          <In>
            <p className="eyebrow">Aegis · AI defense agent</p>
          </In>
          <h1 className="mt-5 text-[clamp(3rem,min(10.2vw,16.5svh),10rem)] leading-[0.9] font-bold tracking-[-0.055em] sm:mt-8">
            <Words text="Every alert," />
            <br />
            <span className="text-faint">
              <Words text="investigated." start={2} />
            </span>
          </h1>
        </div>

        <div
          ref={anchor}
          className="relative mx-auto grid w-full max-w-[1440px] grid-cols-[minmax(0,1fr)] items-end gap-7 px-5 pt-10 will-change-transform sm:px-8 md:grid-cols-2"
          style={{ transform: "translate3d(0, calc(var(--p, 0) * -200px), 0)", opacity: "calc(1 - var(--p, 0) * 3.6)" }}
        >
          <In delay={700}>
            <p className="max-w-[460px] text-[17px] leading-[1.55] text-muted sm:text-[18px]">
              An AI agent that watches your network, identities, apps, data and AI agents, investigates every alert like a senior analyst, and acts only inside limits you set.
            </p>
          </In>
          <In delay={820} className="flex flex-wrap gap-3 md:justify-end">
            <ButtonLink href="#demo">Book a demo</ButtonLink>
            <ButtonLink href="/dashboard" variant="secondary">
              Open the live console
            </ButtonLink>
          </In>
        </div>

        {/* once the globe is whole */}
        <div
          className="pointer-events-none absolute inset-x-0 top-24 mx-auto w-full max-w-[1440px] px-5 sm:top-1/2 sm:-translate-y-1/2 sm:px-8"
          style={{ opacity: "clamp(0, calc((var(--p, 0) - 0.5) * 4), 1)", transform: "translate3d(0, calc((1 - clamp(0, calc((var(--p, 0) - 0.5) * 4), 1)) * 40px), 0)" }}
        >
          <p className="eyebrow">Live view · lab</p>
          <h2 className="mt-4 text-[clamp(2.25rem,5vw,4.75rem)] leading-[0.95] font-bold tracking-[-0.045em]">
            One agent.
            <br />
            <span className="text-faint">Every surface.</span>
          </h2>
          <ul className="mt-6 hidden space-y-2.5 text-[14px] text-muted sm:block">
            <li className="flex items-center gap-3">
              <span className="size-2 rounded-full bg-threat" /> Alert caught
            </li>
            <li className="flex items-center gap-3">
              <span className="size-2.5 rounded-full border border-dashed border-fg" /> Agent investigating
            </li>
            <li className="flex items-center gap-3">
              <span className="size-2 rounded-full bg-ok" /> Contained
            </li>
            <li className="flex items-center gap-3">
              <span className="size-2 rounded-full bg-wait" /> Held for you
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
