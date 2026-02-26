---
title: FIREportfolio Security Checklist
author: claude-sonnet
updated: 2026-02-26
---

# Security Checklist

## Auth & Session
- [x] Supabase Auth with PKCE flow
- [x] Auth middleware on all protected routes
- [x] Redirect unauthenticated users to `/sign-in`
- [x] Sign-out clears session
- [ ] Email confirmation required before account active

## Row-Level Security
- [x] RLS enabled on all tables
- [x] `user_id = auth.uid()` on every policy
- [x] Service role key never in `'use client'` files
- [ ] Manual test: logged-in user cannot read another user's data

## Input Validation
- [x] Server-side validation on all form inputs (actions layer)
- [x] Asset bounds: quantity/price positive, name ≤200 chars, ticker ≤20 chars
- [x] FIRE profile: age 16–100, retirement age > current age, expenses ≥ 0
- [x] AI patch fields allowlisted before applying to DB
- [ ] Ticker: alphanumeric-only enforcement (currently length-only)
- [ ] `dangerouslySetInnerHTML` audit — confirm none used with user data

## API Security
- [x] Price API keys server-side only (`FINNHUB_API_KEY`, `ALPHA_VANTAGE_API_KEY`)
- [x] Anthropic API calls in `"use server"` actions only
- [x] CRON_SECRET validated (min 32 chars in production)
- [ ] Rate limiting on AI endpoints (see `_tasks/fireportfolio-rate-limit-ai.md`)

## AI Safety
- [x] System prompt isolated from user input
- [x] AI output (patch) sanitized + allowlisted before applying
- [x] No AI response rendered as raw HTML
- [ ] Per-user daily query cap
- [ ] No logging of AI prompt/response content

## Infrastructure
- [x] `ANTHROPIC_API_KEY` not `NEXT_PUBLIC_`
- [x] `SUPABASE_SERVICE_ROLE_KEY` not `NEXT_PUBLIC_`
- [x] `.env.local` gitignored, never committed
- [x] HTTPS enforced (Vercel default)
- [ ] Env vars set in Vercel dashboard (pre-deploy)
- [ ] Security headers in `next.config.ts` (CSP, X-Frame-Options)
- [ ] `npm audit` clean before first deploy

## Payments (V2)
- [ ] Stripe Checkout / Customer Portal — no card data on server
- [ ] Webhook signature verification
- [ ] Subscription status checked server-side before premium features
