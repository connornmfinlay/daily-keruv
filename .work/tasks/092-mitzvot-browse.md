# Mitzvot browse screen
Status: done

## Goal
Brief feature 1: "a browsable list of mitzvot, plus a mitzvah of the day". Today the 43 mitzvot in
src/content/mitzvot.json are only reachable as the daily pick and from search (`app/mitzvah/[id].tsx`).

## Acceptance criteria
- New route `app/mitzvot.tsx`: all mitzvot grouped by `category` (daily, prayer, shabbat, kashrut, holidays,
  between-people; section headings in the UI language), each row showing the title (in the UI language) and a
  one-line summary; tap opens `/mitzvah/[id]`. Today's mitzvah (from `getMitzvahOfDay`, src/lib/daily.ts) is
  shown first as a highlighted "Today" row.
- A filter: category chips ("All" + each category) and a text box that filters by title/summary in both
  languages (pure filter function in src/lib/, tested).
- Entry points: a "See all mitzvot" link on the Home mitzvah-of-the-day card, and a "Mitzvot" row in the Learn
  tab (same style as its Tanakh/Notes rows).
- Hebrew RTL correct; dark mode via theme tokens; tradition notes still show on the detail screen.
- i18n keys in src/i18n/en.json and he.json. Tests: the filter function; the screen renders groups, the today
  row, and filtering; the Home link navigates. `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- app/mitzvot.tsx, src/lib/daily.ts (or a new src/lib/mitzvot.ts), the Home mitzvah card component,
  app/(tabs)/learn.tsx, src/i18n/{en,he}.json, tests in src/__tests__/ and src/lib/__tests__/

## Out of scope
- New mitzvot content; tracking which mitzvot you've done.
