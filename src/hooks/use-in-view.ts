"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True while the element is on screen AND the tab is visible.
 * Used to pause canvas / timer animations that nobody can see (big perf win).
 */
export function useInView<T extends Element>(ref: RefObject<T | null>, rootMargin = "100px") {
  const [onScreen, setOnScreen] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return onScreen && tabVisible;
}
