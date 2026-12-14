/**
 * Colours for SVG, canvas and inline styles (places Tailwind classes can't reach).
 * Mirrors the tokens in src/app/globals.css — change both together.
 */
export const palette = {
  bg: "#0a0a0b",
  surface: "#111113",
  surface2: "#18181a",
  raise: "#1f1f22",
  line: "#232326",
  lineStrong: "#313135",
  fg: "#ededea",
  muted: "#a3a3a0",
  subtle: "#8b8b88",
  faint: "#5a5a58",
  ghost: "#3a3a3c",
  bone: "#ededea",

  threat: "#e5484d",
  ok: "#46a758",
  wait: "#e2a336",
} as const;
