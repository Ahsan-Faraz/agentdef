"use client";

import { useRef } from "react";
import { useScene } from "@/components/landing/scene";
import { Stream } from "@/components/landing/stream";
import { In, Words } from "@/components/shared/in";
import { ButtonLink } from "@/components/ui/button";

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, undefined, "exit");

  return (
    <section ref={ref} className="relative flex h-[100svh] min-h-[620px] flex-col overflow-hidden pt-24 sm:pt-28">
      <div
        className="mx-auto w-full max-w-[1440px] px-5 will-change-transform sm:px-8"
        style={{ transform: "translate3d(0, calc(var(--p, 0) * -90px), 0)", opacity: "calc(1 - var(--p, 0) * 1.5)" }}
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

      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-[minmax(0,1fr)] items-end gap-7 px-5 pt-10 sm:px-8 md:grid-cols-2">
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
      <In delay={500} className="relative mt-10 min-h-[150px] flex-1">
        <Stream className="absolute inset-0 h-auto" />
      </In>

    </section>
  );
}
