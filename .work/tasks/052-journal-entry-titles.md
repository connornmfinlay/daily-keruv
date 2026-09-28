# Journal rows show the mitzvah or lesson title
Status: todo
Blocked by: 041

## Goal
Journal entries currently show only "Mitzvah" or "Kavanah lesson". Show what the entry was about (the mitzvah or lesson title, in the current language).

## Acceptance criteria
- Resolve the title from the entry's `kind` and `refId` at display time (mitzvot via `getMitzvah` in `src/lib/daily.ts`, lessons via the Kavanah curriculum lookup), in the user's current language, so switching language updates old entries. If the ref no longer exists, fall back to the current generic label.
- Applies to the journal list, edit view, "this day last month/year" resurfacing and the text export.
- Tapping the title opens the mitzvah (`app/mitzvah/[id].tsx`) or lesson.
- Do not store titles in the entry (no data migration needed); tests for the resolver, fallback and both languages; render test.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/journal.ts, app/journal.tsx, src/components/JournalPrompt.tsx (only if needed), src/lib/__tests__/journal.test.ts, src/__tests__/journal-screen.test.tsx, src/i18n/{en,he}.json

## Out of scope
- Any change to what is stored or synced.
