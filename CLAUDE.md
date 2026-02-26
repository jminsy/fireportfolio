# FIREportfolio

## Stack
- **Framework**: Next.js 15 (App Router), React 19
- **Language**: TypeScript strict
- **Styling**: Tailwind CSS v4 (CSS-first — `@theme {}` in global.css, no tailwind.config.ts)
- **Auth/DB**: Supabase (Auth + Postgres + RLS)
- **Charts**: Recharts
- **Payments**: Stripe
- **AI**: Anthropic Claude SDK (premium tier)
- **Deploy**: Vercel

## Build / Run
```bash
npm run dev       # dev server → localhost:3000
npm run build     # production build
npm run typecheck # tsc --noEmit
npm run lint      # next lint
```

## Architecture
```
src/
├── app/              # Next.js App Router pages + layouts
├── components/       # Shared React components
│   └── charts/       # Recharts wrappers
├── lib/
│   ├── config/       # App-wide constants (fire.ts, ai.ts, validation.ts)
│   ├── fire/         # FIRE math engine (pure TS, zero deps, client-safe)
│   ├── supabase/     # Supabase client + schema
│   └── api/          # External API clients (price feeds)
├── types/            # Shared TypeScript types
└── styles/           # Global CSS + Tailwind v4 theme tokens
```

## Key Files
- `src/types/portfolio.ts` — core domain types
- `src/lib/fire/calculator.ts` — FIRE math engine (pure functions)
- `src/lib/config/fire.ts` — FIRE constants (defaults, age bounds, projection params)
- `src/lib/config/ai.ts` — AI model + token limits (env-overridable)
- `src/lib/config/validation.ts` — field length limits
- `src/lib/config/asset-colors.ts` — TYPE_COLORS + TYPE_LABELS per asset type
- `src/lib/config/api.ts` — rate limit delays

## Conventions
- **Flat src/, not monorepo** — no Turborepo until mobile app warrants it
- **Pure functions for math** — `lib/fire/` has zero side effects, zero deps, runs client-side
- **Supabase RLS** — all tables have row-level security. Never bypass in client code.
- **Free/premium split** — free tier = full app + NL input, premium = AI intelligence layer
- **Server Components by default** — only `'use client'` when interactivity needed
- **No barrel files** — import from specific modules, not index re-exports
- **Config over magic** — all business constants in `lib/config/`, never inline

## Design System
- **Theme**: Dark finance (slate-900 surfaces)
- **Colors**: green (#22c55e) = gains/CTA, red (#ef4444) = losses
- **FIRE tiers**: lean=blue, regular=green, fat=amber, coast=purple
- **Typography**: tabular-nums for financial data, Inter for body

## Mobile-First UI
- `sm:` breakpoints for anything that differs at >640px
- Spacing: `px-4 sm:px-6`, `py-8 sm:py-12`
- Headings: `text-2xl sm:text-3xl`
- Grids: `grid-cols-1 sm:grid-cols-N`
- Panels: `w-full sm:w-[Npx]`
- CTA groups: `flex-col sm:flex-row`
