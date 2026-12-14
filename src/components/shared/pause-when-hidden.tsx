"use client";

import { useRef } from "react";
import { useInView } from "@/hooks/use-in-view";

/** Wrapper that pauses all CSS animations inside it while off screen (see [data-paused] in globals.css). */
export function PauseWhenHidden(props: React.ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  const active = useInView(ref);
  return <div ref={ref} data-paused={!active} {...props} />;
}
