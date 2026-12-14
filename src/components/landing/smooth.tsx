"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/** Lenis smooth scrolling for the marketing pages. Off when the visitor asks for less motion. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, anchors: { offset: -64 }, lerp: 0.11, wheelMultiplier: 1 });
    return () => lenis.destroy();
  }, []);
  return null;
}
