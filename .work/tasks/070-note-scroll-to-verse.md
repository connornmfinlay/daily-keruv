# Opening a note scrolls to its verse
Status: done

## Goal
User request (2026-09-29): opening a note from "My notes" should scroll to the highlighted words, not just open the chunk/chapter (068 follow-up).

## Acceptance criteria
- Opening a highlight from `app/notes.tsx` (own or partner/friend note) opens the reader (Tanakh chapter route or BookReader) and scrolls so the highlighted segment is visible near the top, then briefly pulses the highlight (≈1.5 s glow, respects reduce-motion).
- Implementation: pass the target `segment` (and highlight id) through the route params (`seg` already exists for BookReader; add it for the Tanakh chapter route); `ReadingText` reports each segment's layout y (onLayout) for the target; the screen's ScrollView scrolls once layout is known (and again if text loads late); works in RTL and every layout.
- Works when the highlight's anchor moved (use the resolved segment) and does nothing harmful for orphans.
- Tests: screen tests that `scrollTo` is called with the target segment's y (mock onLayout) for both readers; pulse style present.
- `scripts/check.sh` passes.

## Files likely touched
- app/notes.tsx, app/learn/[bookId].tsx, app/tanakh/[book]/[chapter].tsx, src/components/learn/BookReader.tsx, src/components/learn/ReadingText.tsx, tests

## Out of scope
- Names and friends (071+).
