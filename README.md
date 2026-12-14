# Aegis AI — AI Defense Agent (landing + dashboard)

Next.js 16.5 · React 19.3 · Tailwind CSS 4.3 · TypeScript · Recharts 3 · d3-geo globe · lucide-react

```bash
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint
```

## Structure

```
src/
├─ app/
│  ├─ layout.tsx               # root: fonts, metadata, globals
│  ├─ globals.css              # design tokens (@theme) — brand colors live here
│  ├─ (marketing)/             # route group → "/"  (navbar + footer layout)
│  └─ (dashboard)/dashboard/   # route group → "/dashboard" (sidebar + topbar layout)
│     ├─ page.tsx              # Overview
│     ├─ discovery/            # AI asset inventory (filterable)
│     ├─ runtime/              # Runtime protection + detections (severity filter)
│     ├─ supply-chain/         # Model scans + per-file findings
│     ├─ agents/               # Defense agents status + activity
│     ├─ simulation/           # Red-team campaigns + technique coverage
│     ├─ policies/             # Guardrail policies (toggle on/off)
│     └─ settings/             # Workspace, integrations, team
├─ components/
│  ├─ ui/          # primitives: Card, Badge, ButtonLink
│  ├─ landing/     # hero, agent terminal, engine diagram, globe section, threats grid, CTA
│  ├─ dashboard/   # sidebar, topbar, KPI row, overview rings, charts, detections table, agent feed
│  └─ shared/      # ThreatGlobe (used on both pages)
├─ data/           # mock.ts (overview/landing) + platform.ts (sub-pages) — swap for real API calls later
├─ lib/            # utils, site-config (product name), dashboard-nav (routes), palette (chart colours)
└─ types/          # shared TS types (Detection, Severity, ...)
```

- Rename the product in `src/lib/site-config.ts`.
- Colours: flat graphite theme with one accent. Tokens live in `src/app/globals.css`; charts/canvas read the same values from `src/lib/palette.ts` — change both together. No gradients by design.
- Add a dashboard page: create the route folder, then add it to `src/lib/dashboard-nav.ts` (sidebar, breadcrumb and page header pick it up).
- Charts and the globe are client components; everything else is a server component.
