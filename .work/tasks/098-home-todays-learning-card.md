# Home: one "Today's learning" card (bite-sized reading + kavanah lesson)
Status: todo

## Goal
docs/PRODUCT.md → Home screen sketch lists "Today's bite-sized reading + kavanah lesson", but Home
(app/(tabs)/index.tsx) has no such card. Add one compact card, keeping Home doable in a couple of minutes.

## Acceptance criteria
- A `TodaysLearningCard` (src/components/) on Home, placed after the mitzvah/fact cards and before the
  streak card. Two rows:
  - **Reading:** the user's current Learn book (the one last read, else the first book in src/content/books.ts)
    with its next unit's label; tap opens `/learn/[bookId]` at that unit. Use the existing reading-progress
    state; don't fetch text on Home.
  - **Kavanah:** the next lesson of `currentPath(kavanahPathId, completed)` (src/lib/kavanah.ts) with title and
    minutes; tap opens `/kavanah/[lessonId]`. When every path is done, show a gentle "All paths complete" line
    that opens the Kavanah tab.
- A row shows a subtle check when done today (if the state records that); no guilt wording, no XP change.
- Works offline, RTL, dark mode. i18n en/he. Tests: both rows render and navigate; the all-done state.
- `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/components/TodaysLearningCard.tsx, app/(tabs)/index.tsx, src/i18n/{en,he}.json, src/__tests__/

## Out of scope
- Changing the Learn or Kavanah screens.
