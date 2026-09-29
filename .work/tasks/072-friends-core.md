# Friends: add by invite code, list, remove
Status: done
Blocked by: 071

## Goal
User decision (2026-09-29): besides the partner, you can have friends. Friends can see notes you share with them (073), your streak and level (075), and exchange nudges (074). This task builds the friend graph.

## Acceptance criteria
- Migration `supabase/migrations/0006_friends.sql` (write only, do not apply):
  - `friend_invites (code text pk, inviter uuid, created_at, expires_at default now()+7 days, used_by uuid null)`; RPC `create_friend_invite()` returns a short code (same alphabet/length style as the couple `create_invite`); RPC `redeem_friend_invite(code)` creates the friendship (both directions or a normalised pair `user_a < user_b`), rejects self, expired, used, already friends; rate-limit invites per user per day (e.g. 10).
  - `friendships (user_a uuid, user_b uuid, created_at, primary key (user_a, user_b), check (user_a < user_b))`; RLS select where you are either side; delete where you are either side (unfriend); no direct insert (RPC only).
  - Helper `public.is_friend(uid)` (SECURITY DEFINER, stable) and extend `public.can_see_profile(uid)` from 0005 to include friends.
  - revoke from anon; style like earlier migrations.
- Service `src/services/friends.ts` (shared client, rest-window guard): create invite, redeem, list friends with display names, remove. State `src/state/friends.ts` caches the list on-device.
- Screen `app/friends.tsx` (reachable from Settings and from the partner screen): list of friends (name), "Add a friend" (show my code / enter a code), remove with confirm. Asks for your display name first if empty (071). Explains what friends can see (notes you share with them, your streak and level if you allow it, nudges). en/he.
- Tests: service with mocked client (invite, redeem errors mapped to friendly messages, list, remove); screen tests.
- `scripts/check.sh` passes.

## Files likely touched
- supabase/migrations/0006_friends.sql, src/services/friends.ts, src/state/friends.ts, app/friends.tsx, app/_layout.tsx, app/settings.tsx, app/partner.tsx, src/i18n/*, tests

## Out of scope
- Sharing notes, nudges and progress with friends (073–075).
