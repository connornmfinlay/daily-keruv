# Home XP/level + badges screen + daily actions XP
Status: done
Blocked by: 017, 020

## Goal
Make the whole app feel game-like (docs/PRODUCT.md feature 6): XP and level visible on Home, badges collection, and XP for the daily home actions.

## Acceptance criteria
- Home: a level card (level name en/he on the journey-to-Jerusalem theme, progress ring to next level, total XP) next to/under the streak card; tapping opens `app/progress.tsx`.
- `app/progress.tsx`: level path (all levels, current highlighted), badges grid (earned in colour with date, locked greyed with how-to-earn), Shabbatot kept, best streak.
- XP wiring via `applyAction` (src/lib/progress.ts) in the progress store: reading the mitzvah of the day card ("I read it" tap), each fact card, "Mark today done", compass used within 15 min before a prayer, streak milestones (7/30/100/365) and `shabbatKept` when the counter increments (hook into the streak store changes).
- Level-up and new badge: a celebratory modal (reuse the Kavanah celebration component) — once per event.
- Tests: XP once per action/day, level card renders, badge unlock modal shows once.
- `scripts/check.sh` passes.

## Files likely touched
- app/(tabs)/index.tsx, app/progress.tsx, src/components/{LevelCard,BadgeGrid}.tsx, src/state/progress.ts, src/state/streak.ts, src/i18n/{en,he}.json, tests

## Out of scope
- Partner-joint badges sync.

- NOTE: Added 'dayCompleted' action (10 XP) to src/lib/progress.ts for 'Mark today done' since the engine had no matching action. Compass XP is once per day (engine key has no subject); per-prayer would need a subject. Kavanah lesson level-ups/badges stay on the lesson completion screen, not the global modal, to avoid double celebration.
