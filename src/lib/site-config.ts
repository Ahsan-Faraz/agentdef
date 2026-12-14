/** Central brand + navigation config. Rename the product here. */
export const siteConfig = {
  name: "Aegis",
  tagline: "The AI defense agent",
  description:
    "Aegis is an AI defense agent. It watches your network, identities, applications, data and AI agents, investigates every alert like a senior analyst, and acts inside limits you set.",
  nav: [
    { label: "How it works", href: "#method" },
    { label: "Surfaces", href: "#surfaces" },
    { label: "Red team", href: "#redteam" },
    { label: "Guardrails", href: "#guardrails" },
  ],
} as const;
