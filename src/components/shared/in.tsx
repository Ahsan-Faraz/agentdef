"use client";

import { useEffect, useRef } from "react";

/**
 * Rises and fades its children in the first time they scroll into view.
 * Writes a data attribute directly, so revealing never re-renders React.
 */
export function In({
  as: Tag = "div",
  delay = 0,
  className,
  children,
}: {
  as?: "div" | "li" | "section" | "p" | "span";
  delay?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.in = "1";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as never} data-in="0" className={className} style={delay ? ({ "--d": `${delay}ms` } as React.CSSProperties) : undefined}>
      {children}
    </Tag>
  );
}

/** Splits a line into words that slide up out of a mask, one after another. */
export function Words({ text, start = 0, className }: { text: string; start?: number; className?: string }) {
  return (
    <span className={`words ${className ?? ""}`}>
      {text.split(" ").map((w, i) => (
        <span key={i}>
          <span style={{ "--i": start + i } as React.CSSProperties}>{w}&nbsp;</span>
        </span>
      ))}
    </span>
  );
}
