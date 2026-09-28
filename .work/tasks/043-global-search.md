# Search across mitzvot, guide topics, holidays and kavanah lessons
Status: done
Blocked by: 035

## Goal
One search box to find anything in the bundled content, in English or Hebrew, fully offline.

## Acceptance criteria
- `src/lib/search.ts` (pure, tested): builds an in-memory index at startup from the bundled JSON (mitzvot, Shabbat/Kashrut guide topics and questions, holidays, Kavanah lessons, parsha recaps); matches English words (case- and accent-insensitive) and Hebrew (ignoring nikud and taamim, matching maqaf-joined words); simple ranking (title > body).
- Screen `app/search.tsx` reached from a search icon in the Home header next to Settings (no new tab; five tabs stay). Results grouped by type; tapping opens the right screen (topic, holiday, lesson, mitzvah).
- Respects the tradition setting (hides items for the other tradition).
- Does not search downloaded book or siddur text (too large); a note says so.
- Performance: index built lazily on first open, tested on the current content size.
- Bilingual, RTL, dark mode. Tests: English and Hebrew queries, nikud-insensitive matching, tradition filtering; render test.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/search.ts, app/search.tsx, app/(tabs)/index.tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Full-text search of siddur or books.
