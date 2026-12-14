import { ArrowDown, ArrowUpRight } from "lucide-react";
import { HeroDiagram } from "@/components/landing/hero-diagram";
import { ButtonLink } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      <div aria-hidden className="col-rules pointer-events-none absolute inset-0 -z-10" />

      <div className="mx-auto max-w-[1320px] px-6 pt-32 pb-16 lg:pt-40 lg:pb-24">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-12 lg:items-end lg:gap-8">
          <div className="lg:col-span-7">
            <p className="rise flex items-center gap-3 font-mono text-xs tracking-wide text-subtle">
              <span className="h-px w-8 bg-brand" />
              autonomous network defense
            </p>
            <h1
              className="rise mt-8 text-[clamp(2.75rem,6.2vw,5.6rem)] leading-[0.98] font-medium tracking-[-0.05em] text-balance text-fg"
              style={{ animationDelay: "80ms" }}
            >
              An agent that thinks <span className="mark-in">before it blocks.</span>
            </h1>
          </div>

          <div className="rise lg:col-span-5 lg:pb-3" style={{ animationDelay: "180ms" }}>
            <p className="text-lg leading-[1.65] text-muted">
              Aegis watches every packet on your network, investigates each alert the way a senior analyst would, and
              shuts the attacker out at the router. <span className="text-fg">Under seven seconds, inside limits you set.</span>
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <ButtonLink href="/dashboard" className="h-12 rounded-md px-6 text-[15px]">
                Book a demo <ArrowUpRight className="size-4" />
              </ButtonLink>
              <a href="#incident" className="group inline-flex items-center gap-2 text-[15px] text-muted transition-colors hover:text-fg">
                Follow one attack
                <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" />
              </a>
            </div>
          </div>
        </div>

        <div className="rise mt-16 lg:mt-20" style={{ animationDelay: "300ms" }}>
          <HeroDiagram />
        </div>
      </div>
    </section>
  );
}
