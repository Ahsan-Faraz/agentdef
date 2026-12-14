"use client";

import { useEffect, useEffectEvent, type RefObject } from "react";

/**
 * Scroll progress through a section, 0 → 1, without GSAP.
 *
 * pin:  0 when the section's top reaches the viewport top, 1 when its bottom reaches the viewport bottom.
 *       Use with a tall section and a `sticky top-0 h-svh` child.
 * exit: 0 at rest, 1 once the section has scrolled one full height up.
 *
 * Writes `--p` on the element (for CSS) and calls `onProgress` (for direct DOM writes or a stage index).
 * One rAF per scroll frame, only while the section is near the viewport. Never re-renders by itself.
 */
export function useScene(ref: RefObject<HTMLElement | null>, onProgress?: (p: number) => void, mode: "pin" | "exit" = "pin") {
  const emit = useEffectEvent((p: number) => onProgress?.(p));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let near = true;
    let last = -1;

    const measure = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = mode === "pin" ? r.height - window.innerHeight : r.height;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      if (Math.abs(p - last) < 0.0004) return;
      last = p;
      el.style.setProperty("--p", p.toFixed(4));
      emit(p);
    };
    const request = () => {
      if (near && !raf) raf = requestAnimationFrame(measure);
    };
    // when it leaves, measure once more so it settles exactly at 0 or 1
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (!raf) raf = requestAnimationFrame(measure);
      },
      { rootMargin: "25% 0px" },
    );
    io.observe(el);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    measure();
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      cancelAnimationFrame(raf);
    };
  }, [ref, mode]);
}
