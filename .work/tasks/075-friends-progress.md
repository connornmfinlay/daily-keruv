# Friends see each other's streak and level
Status: done
Blocked by: 072

## Goal
User decision (2026-09-29): friends can see each other's streak and level in a small friends list with progress.

## Acceptance criteria
- Migration `supabase/migrations/0008_progress_summaries.sql` (write only): `progress_summaries (user_id pk references auth.users on delete cascade, streak int >= 0, level int >= 1, xp int >= 0, shabbatot int >= 0, updated_at)`; RLS: upsert own row only; select own and friends' (`is_friend`); revoke anon. Only these numbers — no reading history, notes, location or dates.
- Setting "Show my progress to friends" (default on, explained on the friends screen when you add your first friend; turning it off deletes your row). Push the summary after streak/XP changes (debounced) and on app open; never during a rest window.
- Friends screen shows each friend's name, streak (flame), level and a small progress ring; pull on screen open and app open; cached for offline.
- Tests: service (push/pull/delete-on-opt-out, rest-window) with mocked client; UI.
- `scripts/check.sh` passes.

## Files likely touched
- supabase/migrations/0008_progress_summaries.sql, src/services/progressShare.ts (new), src/state/friends.ts, app/friends.tsx, app/settings.tsx, src/i18n/*, tests

## Out of scope
- Leaderboards or rankings (keep it gentle, not competitive).
