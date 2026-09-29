# Learn reader: treat "Hebrew, instructions in English" as Hebrew-first
Status: done

## Goal
Follow-up from 059's review: the book reader shares the text layout setting. With `heEnInstructions` chosen it currently shows Hebrew and English together. Books have no instructions, so treat `heEnInstructions` exactly like `'he'` in the Learn reader.

## Acceptance criteria
- `src/components/learn/ReadingText.tsx`: `heEnInstructions` shows Hebrew only (English only as the fallback where there is no Hebrew, as for `'he'`).
- A test in the existing reader test file covers it.
- `scripts/check.sh` passes.

## Files likely touched
- src/components/learn/ReadingText.tsx, its test

## Out of scope
- Anything else.
