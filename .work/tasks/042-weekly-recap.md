# Friday weekly recap (doubles as the pre-Shabbat reminder)
Status: todo
Blocked by: 011, 012, 017

## Goal
A calm recap before Shabbat: what you did this week (mitzvot read, chunks read, Kavanah lessons, prayers, streak, XP), one encouraging line, and the reminder that the app rests from candle lighting. It merges with the existing pre-Shabbat reminder so there is one nudge, not two.

## Acceptance criteria
- `src/lib/weeklyRecap.ts` (pure, tested): builds the week's summary from the progress, reading and streak stores; the week runs Sunday to Friday; days with no activity are never called out negatively, and the wording is always encouraging (en/he). The grace-day usage is shown neutrally.
- Screen `app/recap.tsx` opened from the notification and from Home (a small link only on Friday, not a permanent card).
- The pre-Shabbat reminder (`src/lib/notifications.ts`) becomes the recap reminder: default time a few hours before candle lighting (user-configurable in `app/reminders.tsx`), with the existing warning text about the streak and Shabbat. Erev Yom Tov handled by 037.
- Includes a short "getting ready for Shabbat" link to the Shabbat preparation checklist.
- Bilingual, RTL, dark mode. Never scheduled inside a Shabbat/Yom Tov window.
- Tests: recap numbers, empty week wording, reminder timing across time zones; render test.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/weeklyRecap.ts, app/recap.tsx, src/lib/notifications.ts, app/reminders.tsx, app/(tabs)/index.tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Comparing with the partner's stats.
