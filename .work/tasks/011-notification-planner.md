# Notification planner (pure) with Shabbat/Yom Tov silence
Status: done
Blocked by: 005, 006

## Goal
A pure function that turns the user's customisable notification schedule into concrete notification times, never during Shabbat/Yom Tov (docs/PRODUCT.md → Notifications).

## Acceptance criteria
- `src/lib/notifications.ts` (no React, no expo imports):
  - Types: `Reminder = { id: string; kind: 'shacharit'|'mincha'|'maariv'|'dailyLearning'|'kavanah'|'mitzvah'|'preShabbat'|'custom'; enabled: boolean; days: number[] /*0=Sun..6*/; at: { type: 'clock'; hhmm: string } | { type: 'zman'; zman: ZmanKey; offsetMinutes: number }; titleKey?: string }`, `NotificationPrefs = { reminders: Reminder[]; quietHours: { start: 'HH:MM'; end: 'HH:MM' } | null }`, `defaultPrefs()` (sensible defaults: Shacharit at sunrise+30, Mincha at sunset−30 min, Maariv at tzeit+10, daily learning 20:00, preShabbat = 60 min before candle lighting on the day a rest window starts).
  - `planNotifications(prefs, from: Date, days: number, loc, restOpts) → { reminderId; fireAt: Date; kind }[]` sorted; drops any fireAt inside a rest window or inside quiet hours; `preShabbat` fires only before rest windows (and mentions the Shabbat rule via its titleKey).
- Unit tests: zman-relative times, weekday filter, drops Shabbat times (Friday Maariv after candle lighting dropped, Saturday all dropped, Saturday night after havdalah allowed), Yom Tov dropped, quiet hours (incl. overnight range), preShabbat once per window.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/notifications.ts, src/lib/__tests__/notifications.test.ts

## Out of scope
- expo-notifications scheduling, settings UI (task 012).
