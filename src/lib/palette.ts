/**
 * Flat colour palette for charts, canvas and SVG (places Tailwind classes can't reach).
 * Mirrors the tokens in src/app/globals.css — change both together.
 */
export const palette = {
  bg: "#0c0d0f",
  surface: "#131417",
  surface2: "#1a1c20",
  border: "#2c2f35",
  borderStrong: "#3c4047",
  fg: "#ededee",
  muted: "#a6a9af",
  subtle: "#94989f",

  brand: "#5b7cfa",
  brandStrong: "#4a69e0",
  brandDeep: "#2f437f",
  brandLight: "#b4c3fb",
  silver: "#c5c8cd",
  slate: "#7d828a",
  graphite: "#4a4e55",

  ok: "#4ba57e",
  critical: "#e05252",
  high: "#df8740",
  medium: "#cfa83f",
  low: "#7d828a",
} as const;

/** Ordered categorical series: accent first, then neutrals. */
export const series = [palette.brand, palette.silver, palette.brandDeep, palette.slate, palette.graphite] as const;

export const severityColor = {
  critical: palette.critical,
  high: palette.high,
  medium: palette.medium,
  low: palette.low,
} as const;
