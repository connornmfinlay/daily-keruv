# Display names for partner (and later friends)
Status: done

## Goal
User decision (2026-09-29): each person sets a display name in Settings; it is stored in Supabase so the partner (and, after 072, friends) see it. Show the partner's name wherever the app now says "your partner".

## Acceptance criteria
- Migration `supabase/migrations/0005_profiles.sql` (write only, do not apply): `public.profiles (user_id uuid pk references auth.users on delete cascade, display_name text not null check (char_length(trim(display_name)) between 1 and 40), updated_at timestamptz default now())`, RLS: select own row and rows of members of your own couple (a SECURITY DEFINER helper `public.can_see_profile(uid)` that 072 will extend for friends); insert/update only your own row; revoke from anon. Style like 0003/0004.
- Settings: a "Your name" field (en/he, RTL input), stored locally and pushed to `profiles` (upsert) via the shared client (`appSupabase()`); never during a rest window (queue and push after havdalah, like shared notes). If empty when pairing or adding a friend, the pairing screen asks for it first.
- Partner's name is pulled on sync (with the members list) and cached locally; shown in: the notes screen ("From <name>"), the partner note sheet, nudges ("<name> is cheering you on"), the StreakCard/partner panel. Falls back to "your partner" when unknown.
- Tests: service (push/pull, rest-window queue) with mocked client; UI shows the name and the fallback.
- `scripts/check.sh` passes.

## Files likely touched
- supabase/migrations/0005_profiles.sql, src/services/profiles.ts (new), src/services/partnerSync.ts, src/state/settings.ts or a new src/state/profile.ts, app/settings.tsx, app/partner.tsx, src/components/PartnerPanel.tsx, src/components/StreakCard.tsx, app/notes.tsx, src/components/learn/NoteSheet.tsx, src/i18n/*, tests

## Out of scope
- Friends (072).

- NOTE: ReadingText's 'Open your partner’s note' a11y label is not named yet (left alone to avoid clashing with task 070); a highlights.openPartnerNoteNamed key plus withPartnerName() would do it.
