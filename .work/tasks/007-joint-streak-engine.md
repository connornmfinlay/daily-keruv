# Joint streak engine: grace day, Shabbat rule, Shabbatot kept (pure lib)
Status: done

## Goal
The gamified core rules from docs/PRODUCT.md (joint streak, weekly grace day, Shabbat/Yom Tov rule, "Shabbatot kept" counter) as a pure, fully tested reducer. Two partners, one streak.

## Acceptance criteria
- `src/lib/streak.ts` (no React, no hebcal import — rest windows are passed in):
  - State: `{ current: number; best: number; lastCountedDay: string | null /* YYYY-MM-DD local */; graceUsedWeek: string | null /* ISO week id of last grace use */; shabbatotKept: number; brokenOnRestWindowIds: string[]; countedRestWindowIds: string[] }`, `initialStreak`.
  - Events: `{ type: 'dayCompleted'; day: 'YYYY-MM-DD'; by: 'me'|'partner' }` (either partner completing the daily practice counts the day for both), `{ type: 'appOpenedDuringRest'; windowId; by }`, `{ type: 'restWindowEnded'; windowId }`, `{ type: 'dayRolled'; today: 'YYYY-MM-DD' }` (evaluate missed days).
  - Rules:
    - The civil days of Shabbat/Yom Tov (e.g. Saturday, the day after candle lighting) are "rest days": they neither need completing nor break the streak (you can't use the app then). The caller passes `restDays: Set<string>` to `reduce(state, event, ctx: { restDays: Set<string> })`.
    - Missing exactly one non-rest day: covered by the grace day if not already used in that ISO week (weeks start Sunday); streak survives but does not increment for the missed day. Missing a second day in the same week, or 2+ consecutive non-rest days → `current = 0`.
    - `appOpenedDuringRest` by either partner → `current = 0`, window id recorded in `brokenOnRestWindowIds`; grace does NOT apply.
    - `restWindowEnded` for a window not in `brokenOnRestWindowIds` and not already counted → `shabbatotKept += 1` (idempotent).
    - Duplicate `dayCompleted` for the same day is idempotent. `best` tracks max `current`.
  - Pure helper `isoWeekIdSundayStart(day)`.
- Thorough unit tests (TDD skill encouraged): consecutive days, idempotency, single miss uses grace, second miss same week breaks, grace refreshes next week, rest days skipped (Fri completed → Sun completed with Sat as rest day keeps streak), open during rest breaks streak and blocks the counter, partner events behave identically, counter idempotent.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/streak.ts, src/lib/__tests__/streak.test.ts

## Out of scope
- Persistence, Supabase sync, UI, XP/badges.
