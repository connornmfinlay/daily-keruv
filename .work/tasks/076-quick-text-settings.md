# Easier text-language settings: per-reader layout and a quick "Aa" menu
Status: todo

## Goal
User request (2026-09-29): changing the text language is too buried. Their own use: the siddur in Hebrew with English instructions, and Torah/Tanakh in Hebrew and English together — but everyone should be able to choose their own. Make each reader remember its own layout and make it quick to change from inside the reader.

## Acceptance criteria
- Per-reader layout: `TextStylePrefs` gains `layouts: { siddur: TextLayout; tanakh: TextLayout; books: TextLayout }` (Tanakh = the Tanakh chapter reader, the parsha "Read it" text and the daily Tanakh book; books = the other Learn books). Fonts, size, spacing, nikud and the Kabbalistic-name option stay global. Migrate old stored prefs: every context starts from the old single `layout` (persist `version` + `migrate`, tested). A pure helper `layoutFor(prefs, context)` with tests; `heEnInstructions` is offered only for the siddur (it falls back to `he` elsewhere, as 063 did).
- Quick "Aa" button in the header of the siddur reader, the Tanakh chapter reader, the Learn book reader and the parsha reader. It opens a compact bottom sheet for that reader: the layout choices as a segmented list (with short previews), nikud on/off, font size − / +, and "More text settings" → `/text-style`. Changes apply live. en/he, RTL, accessible labels.
- `/text-style` screen: the layout section becomes three rows (Siddur, Tanakh, Other books), each with its own choice; the rest is unchanged.
- The settings cog (existing `SettingsButton`) also appears in the header of every stack screen that has a header (readers, Guide/holiday details, calendar, notes, friends, etc.), not just the tabs — one shared `screenOptions` place, not per-screen copies.
- Tests: store migration; `layoutFor`; the Aa sheet changes the siddur layout without changing Tanakh's; screen tests that the Aa button and the cog render on the readers.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/textStyle.ts, src/state/textStyle.ts, src/components/useReadingStyle.ts, src/components/QuickTextSheet.tsx (new), src/components/siddur/SiddurReader.tsx, src/components/learn/BookReader.tsx, src/components/learn/ReadingText.tsx, src/components/ParshaView.tsx, app/tanakh/[book]/[chapter].tsx, app/text-style.tsx, app/_layout.tsx, src/i18n/en.json, src/i18n/he.json, tests

## Out of scope
- The app's UI language setting (stays in Settings).
