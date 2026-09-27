# Apply the Shabbat/Yom Tov rule on app open + day rollover
Status: todo
Blocked by: 004, 006, 007, 009

## Goal
Connect the pure rules (src/lib/shabbat.ts, src/lib/streak.ts) to the app lifecycle so the streak and the "Shabbatot kept" counter really work (docs/PRODUCT.md → "Shabbat & Yom Tov counter and rule").

## Acceptance criteria
- `src/lib/lifecycle.ts` (pure, no React): `eventsForAppOpen(now, lastSeen: Date|null, loc, opts, state) → StreakEvent[]` producing, in order: `restWindowEnded` for every rest window that ended between lastSeen and now; `dayRolled` for today; `appOpenedDuringRest` if `now` is inside a rest window (by: 'me'). Also returns the `restDays` set (civil dates of rest-window days) for the reducer context.
- Hook `src/state/useAppLifecycle.ts` calls it on mount and on every AppState change to 'active', dispatches the events into the persisted streak store, then saves `lastSeen`. No network calls during a rest window.
- If opened during a rest window: show a full-screen, gentle "Shabbat Shalom" screen (i18n en+he) explaining the streak was reset and encouraging them to close the app. No other UI behind it.
- No location set → rule not applied (nothing to compute); do nothing.
- Unit tests for `eventsForAppOpen`: open on a weekday, open after Shabbat ended (counter event emitted once), open during Shabbat, lastSeen null.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/lifecycle.ts, src/lib/__tests__/lifecycle.test.ts
- src/state/useAppLifecycle.ts, src/state/streak.ts, app/_layout.tsx
- src/components/RestScreen.tsx, src/i18n/{en,he}.json

## Out of scope
- Partner sync (Supabase), notifications.
