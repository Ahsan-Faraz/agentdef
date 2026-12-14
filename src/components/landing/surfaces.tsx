"use client";

import { useEffect, useRef } from "react";
import { AgentsGlyph, AppsGlyph, DataGlyph, HostsGlyph, IdentityGlyph, NetworkGlyph } from "@/components/landing/glyphs";
import { useScene } from "@/components/landing/scene";
import { cn } from "@/lib/utils";

const SURFACES = [
  { name: "Network", threat: "Lateral movement", detail: "The web proxy opened a connection straight to the database. Nobody declared that path.", outcome: "Blocked at the router · 13.4 s", tone: "ok", Glyph: NetworkGlyph },
  { name: "Identity", threat: "Impossible travel", detail: "Berlin, then Lagos four minutes later, right after a burst of MFA pushes.", outcome: "Sessions revoked · 6.9 s", tone: "ok", Glyph: IdentityGlyph },
  { name: "Applications", threat: "SQL injection", detail: "A UNION SELECT hidden in a search box, from an address seen nowhere else.", outcome: "Source blocked · 3.6 s", tone: "ok", Glyph: AppsGlyph },
  { name: "Data", threat: "Bulk read at 03:00", detail: "A service account that reads forty rows an hour read forty-eight thousand.", outcome: "Held for your approval · 4.4 s", tone: "wait", Glyph: DataGlyph },
  { name: "AI agents", threat: "Tool call outside policy", detail: "A support agent, steered by a poisoned ticket, tried to export the database.", outcome: "Call refused · logged with the ticket", tone: "ok", Glyph: AgentsGlyph },
  { name: "Hosts", threat: "Living off the land", detail: "Word spawned PowerShell with an encoded command on a finance laptop.", outcome: "Host isolated · 8.2 s", tone: "ok", Glyph: HostsGlyph },
] as const;

/** Pinned horizontal scene: vertical scroll slides six surfaces past. */
export function Surfaces() {
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const travel = useRef(0);

  // the section is exactly as tall as the sideways distance, so one scroll pixel moves one pixel
  useEffect(() => {
    const sec = ref.current!;
    const tr = track.current!;
    const size = () => {
      travel.current = Math.max(0, tr.scrollWidth - window.innerWidth);
      sec.style.height = `${travel.current + window.innerHeight}px`;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(tr);
    window.addEventListener("resize", size);

    // pause the glyph loops while off-screen
    const svgs = () => sec.querySelectorAll("svg");
    const io = new IntersectionObserver(([e]) => {
      sec.dataset.play = e.isIntersecting ? "1" : "0";
      svgs().forEach((s) => (e.isIntersecting ? s.unpauseAnimations() : s.pauseAnimations()));
    });
    io.observe(sec);
    return () => {
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("resize", size);
    };
  }, []);

  useScene(ref, (p) => {
    if (track.current) track.current.style.transform = `translate3d(${(-p * travel.current).toFixed(1)}px,0,0)`;
    if (count.current) count.current.textContent = `0${Math.min(6, Math.round(p * 5) + 1)}`;
  });

  return (
    <section id="surfaces" ref={ref} data-play="1" className="relative h-[100svh]">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden pt-20 pb-8 sm:pt-24">
        <div className="mx-auto flex w-full max-w-[1440px] items-center gap-4 px-5 sm:px-8">
          <p className="eyebrow">Surfaces</p>
          <span className="h-px flex-1 overflow-hidden bg-line">
            <span className="block h-full origin-left bg-fg" style={{ transform: "scaleX(var(--p, 0))" }} />
          </span>
          <p className="font-mono text-[11px] text-subtle num">
            <span ref={count} className="text-fg">
              01
            </span>{" "}
            / 06
          </p>
        </div>

        <div className="flex flex-1 items-center">
          <div ref={track} className="flex items-stretch gap-4 pr-[8vw] pl-5 will-change-transform sm:gap-6 sm:pl-8 xl:pl-[max(2rem,calc((100vw-1440px)/2+2rem))]">
            {/* intro */}
            <div className="flex w-[min(86vw,520px)] shrink-0 flex-col justify-center pr-4 sm:pr-10">
              <h2 className="text-[clamp(2.8rem,6.4vw,6rem)] leading-[0.92] font-bold tracking-[-0.05em]">
                One agent.
                <br />
                <span className="text-faint">Six surfaces.</span>
              </h2>
              <p className="mt-6 max-w-[400px] text-[17px] leading-[1.55] text-muted sm:text-[18px]">
                The same investigation runs wherever the signal starts. Here is one real catch from each, played on a loop.
              </p>
              <p className="mt-8 font-mono text-[11px] text-faint">scroll →</p>
            </div>

            {SURFACES.map((s, i) => (
              <article key={s.name} className="flex h-[min(68svh,600px)] w-[min(84vw,540px)] shrink-0 flex-col rounded-[24px] border border-line bg-surface p-6 sm:p-8">
                <header className="flex items-baseline justify-between">
                  <h3 className="text-[clamp(1.9rem,3.2vw,2.8rem)] leading-none font-bold tracking-[-0.045em]">{s.name}</h3>
                  <span className="font-mono text-[12px] text-faint">0{i + 1}</span>
                </header>
                <div className="my-auto py-4">
                  <s.Glyph />
                </div>
                <div className="border-t border-line pt-5">
                  <p className="text-[18px] font-semibold tracking-[-0.02em] sm:text-[20px]">{s.threat}</p>
                  <p className="mt-1.5 text-[14.5px] leading-[1.5] text-muted sm:text-[15.5px]">{s.detail}</p>
                  <p className={cn("mt-4 flex items-center gap-2 font-mono text-[11.5px]", s.tone === "ok" ? "text-ok" : "text-wait")}>
                    <span className="size-1.5 rounded-full bg-current" />
                    {s.outcome}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
