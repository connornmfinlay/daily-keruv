# Joint streak sync engine + Supabase schema (no UI)
Status: done
Blocked by: 007, 010

## Goal
Make the streak truly joint across two phones (docs/PRODUCT.md → Joint streak, Sync backend: Supabase, Shared Shabbat rule, "Record Shabbat opens locally and sync them after havdalah. No network use on Shabbat.").

## Design (follow it)
- Event-sourced: each device appends its own streak events (`dayCompleted`, `appOpenedDuringRest`) to a shared per-couple log. Each device rebuilds the joint streak by merging both logs deterministically and replaying through `reduce` from `src/lib/streak.ts` (events from the other device get `by: 'partner'`). `restWindowEnded` / `dayRolled` are derived locally from the calendar during replay, not synced.
- Supabase with anonymous auth. Tables: `couples(id uuid pk, created_at)`, `members(user_id uuid pk references auth.users, couple_id uuid references couples, joined_at)`, `invites(code text pk, couple_id, created_by, expires_at)`, `streak_events(id uuid pk, couple_id, author uuid, kind text, day text null, window_id text null, created_at timestamptz default now(), client_id text unique)`. Row-level security: a member can select/insert only rows of their own couple; `author` must equal `auth.uid()`; invites are redeemable via an RPC `redeem_invite(code)` (security definer) that adds the caller to the couple if it has < 2 members and the code is unexpired.
- No secrets in the repo: the client reads `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` from env (document in `.env.example`); if missing, sync is disabled and the app works solo.

## Acceptance criteria
- `supabase/migrations/0001_joint_streak.sql` implementing the schema, RLS policies and `redeem_invite` / `create_invite` RPCs (6-character code, 48 h expiry).
- `src/lib/streakSync.ts` (pure): `mergeLogs(local, remote) → SyncEvent[]` (dedupe by `client_id`, stable order by day/window then created_at then client_id), `rebuildStreak(events, myId, calendarCtx) → StreakState` (replays, inserting derived `restWindowEnded`/`dayRolled`), unit-tested: both partners completing the same day counts once; partner's Shabbat open breaks the joint streak and blocks the counter for that window; grace per week shared; order independence (shuffle → same state).
- `src/services/partnerSync.ts`: outbox of unsynced local events (persisted); `syncNow()` pushes outbox, pulls remote since last cursor, rebuilds the streak store; guarded by `isRestNow()` (no network during rest windows) and no-ops without env config. `@supabase/supabase-js` added. Tests with the Supabase client mocked.
- `.env.example` with the two variable names (no values); `.gitignore` includes `.env`.
- `scripts/check.sh` passes.

## Files likely touched
- supabase/migrations/0001_joint_streak.sql, src/lib/streakSync.ts (+ test), src/services/partnerSync.ts (+ test), src/state/streak.ts (use rebuild when paired), .env.example, .gitignore, package.json

## Out of scope
- Pairing UI (task 031), partner nudges.

- NOTE: connectStreakSync() is not yet called at app start: wire it (e.g. in useAppLifecycle / 031) with isRestNow from src/state/rest.ts (025) and calendar=(from)=>syncCalendar(from,new Date(),location,restOpts); call syncNow() on foreground.

- NOTE: Joint rebuild replaces the local streak once 2 members exist; history from before sync was wired is not in the log. Partners in different locations (Israel vs diaspora) may produce different rest-window ids for Yom Tov.
