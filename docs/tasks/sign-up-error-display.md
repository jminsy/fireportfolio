---
title: Sign-up page error display
status: todo
priority: 3
type: bug
effort: S
linked_goals: [fireportfolio]
author: claude-sonnet
assignee: human
confirms: none
created: 2026-02-26
success_criteria:
  - Sign-up page shows inline error when email already taken
  - Sign-up page shows inline error on weak password or other Supabase auth errors
  - Error display matches sign-in page pattern (?error= search param)
---

## Context
Sign-in page already reads `?error=` from search params and shows an inline error banner (`src/app/(auth)/sign-in/page.tsx:13`). Sign-up page likely uses the same `signUp` server action pattern but need to verify it redirects with `?error=` on failure and that the page renders it.

Key files:
- `src/app/(auth)/sign-up/page.tsx`
- `src/app/actions/auth.ts`

## Plan
1. Read `sign-up/page.tsx` and `actions/auth.ts` to check current error handling
2. If `signUp` action doesn't redirect with `?error=` on failure, add it
3. If sign-up page doesn't render `?error=`, add the same banner as sign-in page
4. Test: submit with existing email → error appears inline
