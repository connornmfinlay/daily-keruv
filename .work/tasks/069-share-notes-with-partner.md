# Share a note with your partner (opt-in, per note)
Status: done
Blocked by: 068

## Goal
User decision (2026-09-29): notes are private by default, with a per-note "Share with partner" toggle. Shared notes sync through Supabase like the nudges; everything else stays on-device.

## Acceptance criteria
- Migration `supabase/migrations/0004_shared_notes.sql` (do NOT apply it; the orchestrator asks the user): table `shared_notes` (id uuid, couple_id, author_id, anchor jsonb, quote text, note text, color text, book_id text, created_at, updated_at, deleted boolean). RLS: select only rows of your own couple; insert/update/delete only your own rows in your own couple; note length ≤ 2000; mirror the style and checks of `0003_nudges.sql`.
- Service `src/services/sharedNotes.ts` (pattern of the nudges sync in `partnerSync.ts`): push on share/edit/unshare (unshare = soft delete), pull partner's shared notes on app open and on the notes screen; never touches the network during a rest window (reuse the existing guard) — queue changes and flush after havdalah. Unit tests with a mocked Supabase client, including the rest-window queue.
- UI: the highlight sheet gets a "Share with partner" switch (only when paired); partner's shared notes appear in the notes screen under "From <partner name>" and are painted in the reader in a distinct outline style (read-only). Unpaired users see nothing new.
- Privacy copy: the switch explains that only this note, its quote and place are shared. en/he.
- `scripts/check.sh` passes.

## Files likely touched
- supabase/migrations/0004_shared_notes.sql, src/services/sharedNotes.ts, src/state/highlights.ts, src/components/learn/NoteSheet.tsx, app/notes.tsx, src/components/learn/ReadingText.tsx, src/i18n/*, tests

## Out of scope
- Applying the migration (user confirms first). Sharing highlights without a note is allowed (the note may be empty).

- NOTE: The app stores no partner name, so the notes section reads 'From your partner' (en/he). Add a name if a partner-name setting ever exists. Migration 0004 is written but not applied.
