# Share a note with friends (all or chosen)
Status: todo
Blocked by: 072

## Goal
User decision (2026-09-29): when sharing a note you choose who sees it: your partner, all friends, or specific friends.

## Acceptance criteria
- Migration `supabase/migrations/0007_shared_notes_friends.sql` (write only): make `shared_notes.couple_id` nullable; add `to_partner boolean not null default true`, `to_all_friends boolean not null default false`; table `shared_note_recipients (note_id uuid references shared_notes on delete cascade, user_id uuid, primary key (note_id, user_id))` with RLS (author manages; recipient can select own rows). Replace the select policy: author sees own; couple member sees if `to_partner` and same couple; a friend of the author sees if `to_all_friends` or they are a recipient. Insert/update checks: author = auth.uid(); if to_partner then couple_id = my_couple_id(); recipients must be friends (check in a trigger or RPC). Keep existing rows valid (they are partner shares).
- Client: the share control in NoteSheet becomes an audience picker: Partner (if paired), All friends, Choose friends… (multi-select list); summary line shows who it's shared with. Store keeps `audience` on the highlight; the outbox syncs recipients. Pull fetches notes visible to me (partner's and friends'); each shows its author's display name.
- Notes screen: "Shared with me" grouped by person (name). Reader paints others' notes dashed as now.
- Rest-window guard and the existing reliability rules (dropped rejected rows, pull on push failure) still hold. Tests with mocked client; UI tests for the picker.
- `scripts/check.sh` passes.

## Files likely touched
- supabase/migrations/0007_shared_notes_friends.sql, src/services/sharedNotes.ts, src/lib/sharedNotes.ts, src/state/highlights.ts, src/state/sharedNotes.ts, src/components/learn/NoteSheet.tsx, app/notes.tsx, src/i18n/*, tests

## Out of scope
- Nudges, progress.
- NOTE (orchestrator): also replace the ReadingText accessibility label "Open your partner's note" with the author's display name (fallback "your partner"/"your friend"), left over from 071.
