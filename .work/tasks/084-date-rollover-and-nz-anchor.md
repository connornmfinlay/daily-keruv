# Hebrew date rolls over at sunset; Shabbat windows right for UTC+12..+14
Status: todo

## Goal
Two calendar bugs from the handoff follow-ups:
1. `getHebrewDate` (src/lib/calendar.ts) uses the civil day, so Home shows yesterday's Hebrew date after
   sunset. After local sunset (for the user's location) the Hebrew date should be the next day's.
2. `anchor()` in src/lib/shabbat.ts puts a day at UTC noon, which is only the same civil date for
   UTC-11..+11. In New Zealand (+12/+13), Tonga/Samoa (+13) and Kiribati (+14) the Shabbat/Yom Tov windows
   (and rest days) can be a day off.

## Acceptance criteria
- A pure helper (e.g. `hebrewDateFor(now, loc)` or an `afterSunset` flag on `getHebrewDate`) gives the
  next Hebrew day after local sunset; with no location or no sunset (polar), keep the civil day. Home
  (`app/(tabs)/index.tsx:71`) uses it. Existing callers elsewhere (holidays, familyPurity, parsha) are unchanged
  unless they display "today's Hebrew date" to the user.
- `anchor()` picks an instant inside the civil day **in the location's time zone** (e.g. local noon via the
  tz offset), so Pacific/Auckland, Pacific/Tongatapu and Pacific/Kiritimati get the right Friday/Saturday
  windows. Keep behaviour identical for existing zones.
- Tests: Hebrew date just before/after sunset (Jerusalem and New York); a Shabbat window test for
  Pacific/Auckland and Pacific/Kiritimati (candle lighting on the local Friday, havdalah on the local Saturday);
  existing shabbat/calendar tests still pass.
- Also: the `settings-screen` test sometimes times out under load (handoff). If it is still slow, raise its
  timeout; don't change behaviour.
- `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/lib/calendar.ts, src/lib/shabbat.ts, app/(tabs)/index.tsx, their tests in src/lib/__tests__/,
  src/__tests__/settings-screen.test.tsx

## Out of scope
- Any UI change beyond the date on Home.
