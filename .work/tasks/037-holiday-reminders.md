# Holiday and fast-day reminders (incl. erev Yom Tov warning)
Status: done
Blocked by: 035, 011, 012

## Goal
Extend the notification planner with holiday-aware reminders, all subject to the existing rule of **no notifications on Shabbat or Yom Tov**, and make the pre-Shabbat warning also cover erev Yom Tov so nobody loses a streak by surprise (`docs/PRODUCT.md`).

## Acceptance criteria
- New reminder kinds in `src/lib/notifications.ts` (pure, tested): **prep reminder** (N days before, driven by `leadDays` in `holidays.json`, e.g. "Sukkot is in 3 weeks: time to order a lulav and etrog"), **erev Yom Tov warning** (same wording as the pre-Shabbat one: "the app rests from candle lighting; you'll lose the streak if you open it"), **fast-day** reminders (the evening before: pre-fast meal; morning: fast begins / ends with tzeit time from hebcal for the user's location), **Chanukah candle lighting** each evening.
- Every kind can be switched on or off and timed in `app/reminders.tsx` (existing fully customisable schedule, quiet hours).
- Nothing is scheduled inside a Shabbat or Yom Tov window; a reminder that would fall inside one moves to before candle lighting or is dropped, per the existing planner rules.
- Israel vs. diaspora Yom Tov days respected.
- Wording is warm, never guilt-inducing; en and he.
- Tests: planner output for a diaspora and an Israel location across Sukkot, Yom Kippur (fast start and end) and Chanukah; nothing inside rest windows.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/notifications.ts, src/state/notifications.ts, app/reminders.tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Real-device notification testing (needs a development build; goes in the double-check batch).
