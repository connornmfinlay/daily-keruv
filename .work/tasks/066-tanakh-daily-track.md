# Learn: a daily bite-sized track through Tanakh
Status: done
Blocked by: 065 (uses its catalogue)

## Goal
User decision (2026-09-29): besides chapter browsing, offer Tanakh as a bite-sized book in the existing Learn "Books" list, read in ~150-word chunks with "I read it", progress and XP like the other books.

## Acceptance criteria
- Add a `tanakh` book to `src/content/books.ts` whose units are every chapter of the 39 books in order (built from `src/content/tanakh.ts`, not duplicated), unit kind `chapter`, Tanakh versions (Hebrew CC-BY-SA, English JPS 1917), labels "Genesis 1" / "בראשית א".
- Reading it through the existing BookReader works unchanged (chunking, prefetch, progress, XP). Its progress is separate from the chapter-study progress of 065; when a daily-track chunk completes a whole chapter, also mark that chapter read in the 065 store (one-way, tested).
- Tests: units count equals the sum of chapter counts (929); first/last labels; the chapter-complete bridge.
- `scripts/check.sh` passes.

## Files likely touched
- src/content/books.ts, src/components/learn/BookReader.tsx (bridge only), src/state/tanakh.ts, tests

## Out of scope
- Anything in the Tanakh study screens.
