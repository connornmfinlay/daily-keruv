# Text style: Hebrew prayers with English instructions
Status: done
Blocked by: 057 (note rows must follow the choice too)

## Goal
User request (2026-09-29): "add an English instructions option in the text settings so that only the instructions in the siddur appear in English and the siddur is only displaying Hebrew".

## Acceptance criteria
- New layout value `'heEnInstructions'` in `TextLayout` (`src/lib/textStyle.ts`), offered on `app/text-style.tsx` as "Hebrew, instructions in English" / "עברית, הוראות באנגלית", placed right after "Hebrew only". Persisted like the other layouts (old stored values still load).
- Pure helper (in `src/lib/siddurReader.ts` or `siddurText.ts`) with unit tests that decides, per row, what to show in this layout:
  - Prayer text: Hebrew only (never the English translation).
  - A Hebrew segment that is entirely instruction/note/heading-instruction (`kind` instruction/note, or all runs `instruction`): show the English segment instead when it exists and has text; else keep the Hebrew.
  - A mixed Hebrew segment that starts with instruction runs (e.g. `<small>בעשי"ת:</small> זָכְרֵנוּ…`): replace the leading Hebrew instruction runs with the English segment's leading instruction runs (e.g. `During the Ten Days of Penitence add:`) when the English starts with some; keep the Hebrew prayer runs. Strip a stray opening "(" left from the English.
  - Bundled note rows (057, 058 links) show their English.
  - `hebrewOnly` sections and sections with no English keep Hebrew instructions (missing English is fine).
- `SiddurRowView` renders the result; English instruction text is LTR, left-aligned in its own line, instruction style; the prayer stays RTL. Koren-style spacing is used for the Hebrew.
- Tests: unit tests on real Metsudah shapes (Patriarchs 4, Thanksgiving 1 & 7, Tefillin 2) and a screen test that switches the layout and sees English instructions and no English prayer text.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/textStyle.ts, src/state/textStyle.ts, app/text-style.tsx, src/lib/siddurReader.ts, src/components/siddur/SiddurRowView.tsx, src/i18n/en.json, src/i18n/he.json, tests

## Out of scope
- The book reader (Learn tab) layouts.

- NOTE (review): the Learn book reader treats heEnInstructions like both languages (src/components/learn/ReadingText.tsx showEn); follow-up task 063.
