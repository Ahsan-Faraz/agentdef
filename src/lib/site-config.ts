/** Central brand + navigation config. Rename the product here. */
export const siteConfig = {
  name: "Aegis AI",
  tagline: "The AI defense agent for your network",
  description:
    "Aegis watches your network, has an AI agent investigate every alert like an analyst, and blocks attackers at the router in seconds.",
  nav: [
    { label: "Incident", href: "#incident" },
    { label: "Threats", href: "#threats" },
    { label: "Guardrails", href: "#safety" },
    { label: "Proof", href: "#proof" },
  ],
} as const;
