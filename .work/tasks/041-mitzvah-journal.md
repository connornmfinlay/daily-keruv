# Mitzvah and kavanah journal
Status: done
Blocked by: 019, 020

## Goal
A one-line optional reflection after the daily mitzvah or a Kavanah lesson, kept privately on-device, so progress feels personal rather than only points. Warm and optional; never required, never graded.

## Acceptance criteria
- After "I read it" on the mitzvah card or completing a Kavanah lesson, an optional prompt ("What stayed with you?" with 2–3 rotating gentle prompts, en/he) with a one-line text field and Skip. Skipping never loses XP or streak.
- `src/state/journal.ts`: entries `{ id, date, kind, refId, text }` persisted on-device only (AsyncStorage); no sync, no analytics.
- Screen `app/journal.tsx` (from Settings and from the Progress screen): entries by date, edit and delete, and a "this day last month/year" resurfacing (pure function, tested).
- Export as plain text via the share sheet (user-initiated).
- Data can be wiped from Settings. Not included in the partner sync.
- Bilingual, RTL, dark mode; text fields handle Hebrew and English input.
- Tests: store, resurfacing function, prompt rotation; render test for the prompt and the list.
- `scripts/check.sh` passes.

## Files likely touched
- src/state/journal.ts, src/lib/journal.ts, src/components/{JournalPrompt}.tsx, app/journal.tsx, src/components/MitzvahCard.tsx, src/components/kavanah/LessonPlayer.tsx, app/settings.tsx, app/progress.tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Sharing entries with the partner; XP for writing (writing is never rewarded, to avoid pressure).
