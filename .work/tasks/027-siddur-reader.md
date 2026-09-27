# Siddur: service list + reader
Status: todo
Blocked by: 023, 025, 026

## Goal
The daily siddur people actually use: pick a service (current one highlighted from zmanim), read it with today's calendar-aware inserts, in the chosen text style and layout.

## Acceptance criteria
- Tabs: add a **Siddur** tab (after Home) with a book icon; labels en/he (סידור). Keep all other tabs.
- `app/(tabs)/siddur.tsx`: list of services for the nusach (from src/lib/siddur.ts) with the current/next prayer highlighted via `getNextPrayer`; download status and a "download siddur" button/progress (from `useSiddurDownload`); a gentle note that on Shabbat and Yom Tov a printed siddur is used.
- `app/siddur/[service].tsx`: resolves sections with `resolveService(nusach, service, getSiddurFlags(...), weekday)`; loads each section's text from the text store (offline); parses with `parseSegment`, applies `normalizeDivineName` (per `kabbalisticName`), `stripNikud` (per `nikud`); renders in the chosen layout:
  - 'he' / 'en' single language; 'sideBySide' (two columns on wide screens ≥ 600dp, else alternating blocks); 'interlinear' (he segment then en segment); 'koren': `toPhraseLines` per segment, centred-left poetic lines, generous spacing, he/en alternating blocks.
  - Segment kinds styled from `resolveTextStyle`: headings, instructions (small, muted), notes (collapsible, collapsed by default), footnotes hidden behind a small marker.
  - Today's inserts that are included get a subtle gold side marker ("added today").
  - `hebrewOnly` sections show Hebrew only with a small "no English available" hint.
  - A section index (sticky header / jump list) and "jump to Amidah".
  - Uses a virtualised list (FlatList/SectionList) for performance.
- If the siddur isn't downloaded yet: show download progress, render sections as they arrive.
- Render tests with a mocked store containing fixture segments: service list highlights the current prayer; reader shows Ya'aleh V'Yavo only on Rosh Chodesh; each layout renders; Kabbalistic option on/off; nikud off.
- `scripts/check.sh` passes.

## Files likely touched
- app/(tabs)/_layout.tsx, app/(tabs)/siddur.tsx, app/siddur/[service].tsx, src/components/siddur/*, src/i18n/{en,he}.json, src/__tests__/siddur-*.test.tsx

## Out of scope
- Inline kavanah notes and the compass button (task 028).
