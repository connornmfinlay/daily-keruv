# XP, levels and badges engine (pure lib)
Status: done

## Goal
Make it game-like and satisfying (docs/PRODUCT.md feature 6): XP for daily actions, levels with names, badges — rewarding, never shaming.

## Acceptance criteria
- `src/lib/progress.ts` (no React): 
  - `XP_RULES`: mitzvahRead 5, factRead 2 each, prayerMarked 10 (per service, once per day each), learningChunk 10, kavanahLesson 20, compassUsedBeforePrayer 3, streakMilestone bonus (7/30/100/365 days: 50/200/500/1500), shabbatKept 50.
  - `applyAction(state, action, dayKey) → { state, gained: number, newBadges: Badge[], levelUp?: Level }` — idempotent per (action, day, subject).
  - Levels: XP thresholds with bilingual names on a journey-to-Jerusalem theme (e.g. Traveller/עובר אורח → Pilgrim/עולה רגל → … → Jerusalemite/ירושלמי); `levelFor(xp)`, `progressToNext(xp) → 0..1`.
  - Badges (bilingual name + description + id): first mitzvah, 7-day streak, 30-day streak, first Shabbat kept, 4 Shabbatot kept, first kavanah unit completed, 100 prayers marked, first siddur use, compass explorer. Joint badges flagged `joint: true`.
- Unit tests: XP accumulation, idempotency, level boundaries, badge unlocks once.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/progress.ts, src/lib/__tests__/progress.test.ts

## Out of scope
- UI, persistence, sync.

- NOTE: Added 0-XP actions kavanahUnitCompleted and siddurUsed to drive badges; compass explorer = 10 compass uses (COMPASS_EXPLORER_USES). done-key map grows unbounded; persistence task may want to prune old days.
