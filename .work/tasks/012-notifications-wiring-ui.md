# Schedule notifications on device + notification settings UI
Status: done
Blocked by: 004, 011

## Goal
Use expo-notifications to schedule the planned reminders, and let the user fully customise them.

## Acceptance criteria
- Dep: expo-notifications (install via `EXPO_OFFLINE=1 npx expo install` or matching SDK version with npm).
- Notification prefs persisted in a zustand store (`src/state/notifications.ts`), default from `defaultPrefs()`.
- `src/services/scheduler.ts`: requests permission; cancels all app-scheduled notifications and schedules the next 7 days from `planNotifications` (iOS limit: cap at 60). Re-run on app open, after prefs/location/tradition change.
- Settings → "Reminders" screen: toggle each reminder, choose days, choose clock time or zman+offset, quiet hours, and a note that nothing is sent on Shabbat/Yom Tov. All strings en+he.
- Unit test for the scheduler with expo-notifications mocked (cancels then schedules planned items, respects cap).
- `scripts/check.sh` passes.

## Files likely touched
- src/state/notifications.ts, src/services/scheduler.ts, src/services/__tests__/scheduler.test.ts
- app/reminders.tsx, app/settings.tsx (link), src/i18n/{en,he}.json, package.json, app.json (plugin)

## Out of scope
- Partner nudges, push notifications from a server.

- NOTE: Ideas: set a foreground Notifications.setNotificationHandler if reminders should show while the app is open; debounce reschedule while typing in the Reminders screen (currently each valid edit re-runs, serialised).
