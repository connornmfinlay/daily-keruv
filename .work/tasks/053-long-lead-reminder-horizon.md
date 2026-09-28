# Long-lead holiday reminders: reliable scheduling
Status: todo
Blocked by: 037

## Goal
The scheduler plans only `PLAN_DAYS = 7` ahead, so a 28-day lulav reminder is scheduled only if the app is opened in the week before it fires. Make long-lead prep reminders reliable without scheduling too many notifications.

## Acceptance criteria
- `planNotifications` (or the scheduler) looks further ahead for `holidayPrep` reminders only (for example 35 days, covering the longest `leadDays` in `holidays.json`), while other kinds keep the 7-day horizon. Work out the horizon from the data rather than hard-coding a number where possible.
- The `MAX_SCHEDULED` cap (60) cannot be exhausted by long-lead reminders crowding out the near-term ones: order by fire time and reserve room for the next 7 days.
- Still nothing in Shabbat/Yom Tov windows (existing move-to-day-before rule stays) and quiet hours respected.
- Tests: a reminder 28 days out is planned from today; the near-term reminders are never dropped in favour of far ones; Israel and diaspora.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/notifications.ts, src/services/scheduler.ts, src/lib/__tests__/holidayReminders.test.ts, src/services/__tests__/*.test.ts

## Out of scope
- New reminder kinds.
