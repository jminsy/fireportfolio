---
title: EditChat retry affordance on network error
status: todo
priority: 4
type: bug
effort: S
linked_goals: [fireportfolio]
author: claude-sonnet
assignee: human
confirms: none
created: 2026-02-26
success_criteria:
  - When AI call fails, input field remains enabled (not stuck disabled)
  - Error message in chat includes a "Retry" action or is clearly dismissable
---

## Context
`EditChat.tsx` uses `useTransition` — if `chatEditAsset` throws or returns an error string, `isPending` resets but the error message shows in chat as a bubble. Input field re-enables correctly (transition ends). Main issue is UX clarity: the error bubble looks like an AI response, not a system error.

Key files:
- `src/components/EditChat.tsx`
- `src/app/actions/assets.ts` — `chatEditAsset` returns `{ reply: "Error: ..." }` on failure

## Plan
1. In `EditChat`, detect if the assistant reply starts with "Error:"
2. Render error replies with distinct styling (red/amber tint) vs normal AI messages
3. Pre-populate input with the last user message so they can retry with one click
