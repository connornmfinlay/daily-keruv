# Torah feed: one verse per card, swiped vertically
Status: done

## Goal
A reels-style way to learn the Five Books of Moses (user request 2026-11-01). Full-screen cards, one verse each,
swiped vertically. Two orders with a switch: continue from where you left off (Genesis 1:1 → end of Deuteronomy)
or this week's parsha.

## Acceptance criteria
- Pure logic in `src/lib/torahFeed.ts` (tested): the five books, the next/previous chapter within the Torah only,
  the parsha range for a week (from `@hebcal/leyning`'s summary, e.g. "Genesis 1:1-6:8", combined parshiot as one
  range), and which chapters a range spans.
- State `src/state/torahFeed.ts` (persisted, on-device): mode (`continue` | `parsha`), the continue position
  (book, chapter, verse), and the last verse seen per parsha week.
- Screen `app/torah.tsx`:
  - Vertical paged list, one verse per card at the full screen height; resumes at the saved verse.
  - Text from the shared text store with `TANAKH_VERSIONS` (Hebrew + English; Hebrew only if English is missing).
  - Loads the next chapter when nearing the end and prefetches the one after.
  - Swiping past a chapter's last verse marks that chapter read through `useTanakh.markRead` (XP once, streak).
  - Header switch between the two orders; parsha mode shows the parsha name and stays inside its range.
  - Offline/error state with retry, like the Tanakh reader. Hebrew UI is RTL.
  - Card actions reserved for "Commentary" (task 103) and "Insights" (task 104).
- Learn tab: a "Torah feed" entry in the Tanakh card.
- en/he strings. Tests for the lib and the screen (mocked text store). `scripts/check.sh` passes.

## Files likely touched
- src/lib/torahFeed.ts, src/state/torahFeed.ts, app/torah.tsx, app/(tabs)/learn.tsx, src/i18n/en.json, src/i18n/he.json,
  src/lib/__tests__/torahFeed.test.ts, src/__tests__/torah-feed-screen.test.tsx

## Out of scope
- Commentaries (103), AI insights (104), highlights/notes on cards.

## Done (2026-11-01, orchestrator inline)
- src/lib/torahFeed.ts (+ tests), src/state/torahFeed.ts, app/torah.tsx, Learn tab card, en/he strings,
  src/__tests__/torah-feed-screen.test.tsx. `scripts/check.sh` passes.
- A chapter counts as read when its last verse card is shown and the feed included its first verse
  (so a parsha that starts mid-chapter doesn't mark that chapter read).
- Resuming mid-Torah: the first card offers "Back to <previous chapter>" (restarts the feed there) rather than
  prepending verses, which would shift the paged list.
- Long verses get a smaller font so one verse fits a screen; nikud follows the text-style setting, layout the
  Tanakh layout (Hebrew only / English only / both).
- NOTE: device test still needed (paging feel, long verses on small phones, RTL in Hebrew UI).
