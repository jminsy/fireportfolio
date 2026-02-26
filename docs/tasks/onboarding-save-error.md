---
title: Onboarding save error feedback
status: todo
priority: 2
type: bug
effort: S
linked_goals: [fireportfolio]
author: claude-sonnet
assignee: human
confirms: none
created: 2026-02-26
success_criteria:
  - If FIRE profile save fails, user sees an error message (not silent fail)
  - If initial asset save fails, user sees an error message
  - Error is displayed inline (not just console/toast that might be missed)
---

## Context
Onboarding is the first-run critical path. Silent save failure = user ends up on dashboard with no data and no explanation. `createAction` wrapper logs to terminal but doesn't surface to UI unless callsite calls `toast.error()`.

Key files:
- `src/app/(app)/onboarding/page.tsx`
- `src/app/(app)/onboarding/assets/page.tsx`
- `src/app/actions/onboarding.ts`

## Plan
1. Read onboarding pages and `onboarding.ts` action to check current error handling
2. Add `toast.error()` at callsites where save actions are called, if missing
3. If pages lack `<Toaster />`, confirm root layout includes it (it does — `layout.tsx`)
4. Test: simulate save failure (e.g., remove required field) → error visible to user
