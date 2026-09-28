# Home: upcoming-holiday card and prep checklist
Status: todo
Blocked by: 035

## Goal
Help the couple be ready in time: a Home card that appears only when a holiday is near, and a tick-off "what to get" list, in the same calm style as the Shabbat preparation checklist. Home must stay simple (`docs/PRODUCT.md` "Keep it simple"), so the card exists only during the lead-up and replaces nothing permanent.

## Acceptance criteria
- Card shows only when a holiday or fast day is within 21 days (Rosh Chodesh and minor days excluded from the card): name, Hebrew date, "in N days", and up to three things to get or do next, from the `prep` list in `holidays.json` ordered by `leadDays`. Tapping opens the holiday detail screen.
- Full prep checklist on the holiday detail screen (e.g. Sukkot: sukkah, lulav and etrog, decorations, guests; Yom Kippur: pre-fast meal, non-leather shoes, candles). Ticks are on-device, keyed by holiday and Hebrew year so they start fresh each year (model on `src/state/shabbatChecklist.ts`). **No XP**, no shaming when items are not ticked.
- Items that are overdue for their `leadDays` are shown gently ("worth getting soon"), not in red.
- No card on Shabbat or Yom Tov windows (the app shows the rest screen then anyway).
- Bilingual, RTL, dark mode.
- Tests: card visibility window, checklist persistence and reset by year, render test.
- `scripts/check.sh` passes.

## Files likely touched
- app/(tabs)/index.tsx, src/components/HolidayCard.tsx, src/state/holidayChecklist.ts, src/lib/holidays.ts, src/i18n/{en,he}.json, tests

## Out of scope
- Notifications (037).
