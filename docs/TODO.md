---
title: FIREportfolio V1 Tasks
author: claude-sonnet
updated: 2026-02-26
---

# V1 Tasks

## Auth & DB
- [x] Supabase project + keys
- [x] Schema SQL (portfolios, assets, snapshots, fire_profiles)
- [x] RLS policies
- [x] Supabase client (server + browser)
- [x] Sign up / sign in pages
- [x] Auth middleware (protected routes)
- [x] Sign out + session management

## Onboarding
- [x] FIRE profile form (age, income, expenses, retirement age, fire_type)
- [x] Initial asset entry step (NL input via AI)
- [x] Save to Supabase on completion

## Portfolio
- [x] Asset add (NL text → AI parse → confirm)
- [x] Asset edit / delete (EditChat)
- [x] Portfolio list view
- [x] Price fetching (Finnhub stocks, Alpha Vantage TSX, CoinGecko crypto)
- [x] Price storage in Supabase (cron refresh weekdays 9:30 PM EST)

## FIRE Dashboard
- [x] Net worth total
- [x] FIRE number (lean/regular/fat/coast/barista)
- [x] Years to FIRE + monthly gap + coast FIRE status
- [x] Progress bar
- [x] Portfolio diversity chart (pie)
- [x] Net worth over time chart
- [x] FIRE projection chart

## Snapshots
- [x] Manual refresh trigger (RefreshPricesButton)
- [ ] Auto-snapshot on login (daily max) — see `docs/tasks/auto-snapshot-on-login.md`

## Deploy
- [ ] Environment variables set in Vercel dashboard
- [ ] Custom domain
- [ ] OG image + meta tags
