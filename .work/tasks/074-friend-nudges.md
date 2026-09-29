# Nudges for friends
Status: done
Blocked by: 072 (and after 075, which also edits the friends screen)

## Goal
User decision (2026-09-29): send friends the same gentle preset nudges you send your partner.

## Acceptance criteria
- Migration `supabase/migrations/0009_friend_nudges.sql` (write only): `friend_nudges (id, sender, recipient, kind in ('cheer','thinking','together'), day text, client_id unique, created_at, unique (sender, recipient, day))`; RLS: insert as self to a friend (`is_friend(recipient)`) with day within ±1 of server date (like 0003); select where you are sender or recipient; append-only; revoke anon.
- Friends screen: a nudge button per friend (one per friend per day), same presets and wording as partner nudges; received friend nudges show like partner nudges with the sender's name. Never during a rest window (clients gate it, like partner nudges).
- Tests with mocked client; UI tests.
- `scripts/check.sh` passes.

## Files likely touched
- supabase/migrations/0009_friend_nudges.sql, src/services/partnerSync.ts or a new src/services/friendNudges.ts, app/friends.tsx, nudge display component, src/i18n/*, tests

## Out of scope
- Changing partner nudges.
- NOTE (review): received friend nudges show only on the Friends screen (not Home); Refresh does not re-pull nudges. Possible follow-up.
