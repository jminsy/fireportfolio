---
title: Auto-snapshot on login (daily max)
status: todo
priority: 2
type: feature
effort: M
linked_goals: [fireportfolio]
author: claude-sonnet
assignee: human
confirms: none
created: 2026-02-26
success_criteria:
  - Dashboard triggers a snapshot on load if none exists for today
  - No duplicate snapshot if one already exists for today (daily max enforced)
  - Net worth chart shows data points for users who haven't had cron run yet
---

## Context
The cron job runs weekdays at 9:30 PM EST and captures snapshots. New users or those who visit before cron runs will see an empty net worth chart. `captureSnapshot` in `src/lib/supabase/snapshots.ts` already enforces daily-max deduplication. Just needs to be called on dashboard load.

Key files:
- `src/app/(app)/dashboard/page.tsx` — server component, best place to trigger
- `src/lib/supabase/snapshots.ts` — `captureSnapshot(portfolioId, supabase)`
- `src/app/api/cron/refresh-prices/route.ts` — reference implementation

## Plan
1. Read `snapshots.ts` to confirm `captureSnapshot` signature and dedup logic
2. In `dashboard/page.tsx`, after fetching assets, call `captureSnapshot(portfolio.id, supabase)`
3. Pass current asset prices as `priceOverrides` map (built from assets array)
4. Fire-and-forget (don't await if it slows page) or await silently — snapshot failure should not block dashboard render
5. Verify net worth chart populates on first dashboard visit
