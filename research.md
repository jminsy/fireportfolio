---
title: FIREportfolio Research
author: claude-opus
created: 2026-02-26
updated: 2026-02-26
---

# Research

## FIRE Math

### Core Formulas
- **FIRE Number** = Annual Expenses × (1 / Withdrawal Rate)
  - Standard: 4% rule → 25× expenses
  - Conservative: 3.5% → 28.6× expenses
- **Coast FIRE** = FIRE Number / (1 + growth_rate)^years_to_retirement
  - Amount needed today such that compounding alone reaches FIRE number by retirement
- **Years to FIRE** = ln(FIRE_Number × r + savings) / ln(1 + r) - ln(savings × r + savings) / ln(1 + r)
  - Simplified: iterative projection more practical than closed-form
- **Lean FIRE** = 40-60% of regular FIRE number (bare essentials)
- **Fat FIRE** = 150-200% of regular FIRE number (comfortable lifestyle)
- **Barista FIRE** = partial retirement, part-time covers expenses, portfolio grows untouched

### Assumptions
- Default real return: 7% (stocks historical avg minus inflation)
- Default inflation: 3%
- Default withdrawal rate: 4% (Trinity Study)
- Social Security: optional offset, not counted by default

## Price APIs (Free Tier)

| API | Asset Class | Rate Limit | Notes |
|-----|------------|------------|-------|
| Alpha Vantage | Stocks, ETFs, Forex | 25/day (free) | Best free stock API. Premium: 75/min |
| CoinGecko | Crypto | 10-30/min (free) | No key needed for basic. Pro for reliability |
| Exchange Rates API | Forex | 250/month (free) | Backup for currency conversion |

### Decision: Alpha Vantage + CoinGecko for V1
- Covers stocks + crypto, both have free tiers
- Alpha Vantage daily limit is tight — cache aggressively, batch at market close
- CoinGecko free tier sufficient for crypto prices

## Competitors

| App | Strengths | Weaknesses |
|-----|-----------|------------|
| Empower (Personal Capital) | Full aggregation, net worth tracking | Heavy, enterprise feel, no FIRE focus |
| ProjectionLab | Excellent FIRE modeling | Complex UI, learning curve, no portfolio tracking |
| Kubera | Clean design, crypto support | Expensive ($150/yr), no FIRE math |
| cFIREsim | Gold standard FIRE calculator | Pure calculator, no portfolio, dated UI |
| Sharesight | Great portfolio tracking | No FIRE features, Australia-focused |

### Our gap: Clean portfolio tracking + native FIRE math + AI insights

## Tech Decisions

| Decision | Chosen | Over | Why |
|----------|--------|------|-----|
| Framework | Next.js 15 | Astro, SvelteKit | Interactive data-heavy app, RSC for perf |
| Auth | Supabase Auth | Clerk, NextAuth | Free, RLS-native, one fewer dep |
| DB | Supabase Postgres | PlanetScale, Neon | Auth + DB unified, generous free tier |
| Charts | Recharts | TradingView, Victory | Fastest for area/line, React-native. TradingView V2 |
| CSS | Tailwind v4 | CSS Modules, styled-components | Team convention, CSS-first config |
| AI | Claude API | OpenAI, local | Best reasoning for financial analysis |
| Payments | Stripe | Paddle, Lemon Squeezy | Most mature, best docs |
