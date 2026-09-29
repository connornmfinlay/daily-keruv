# Highlights and notes: data model, anchoring and store (pure)
Status: done

## Goal
User request (2026-09-29): make notes on what you have read, by highlighting words or phrases, in every Learn book and the Tanakh study section. This task is the pure core; the UI is task 068.

## Acceptance criteria
- `src/lib/highlights.ts` (pure, no React), unit tested:
  - `tokenizeSegment(html, lang)`: words of a segment after `parseSegment` (markup and footnotes removed), each with its index and text; punctuation stays attached to its word; maqaf (־) splits Hebrew words; tokens are stable regardless of the nikud/cantillation display setting (tokenise the source text; offer a `displayText` separately).
  - Anchor type: `{ ref: string /* Sefaria ref of the unit, e.g. "Genesis 1" or "Shulchan Arukh, Orach Chayim 1" */, segment: number /* 0-based within the unit */, lang: 'he'|'en', start: number, end: number /* inclusive word indexes */, quote: string /* the words, nikud stripped */ }`.
  - `resolveAnchor(anchor, segmentHtml)`: returns the word range if the quote still matches at those indexes, else searches the segment for the quote (nikud-insensitive) and returns the moved range, else null (orphaned — shown in the notes list only).
  - `rangesForSegment(highlights, ref, segment, lang)`: non-overlapping display spans (later highlight wins on overlap), for rendering.
- Highlight type: `{ id, anchor, color: 'gold'|'blue'|'green', note?: string, bookId: string, createdAt, updatedAt, shared: boolean, sharedId?: string }`.
- Store `src/state/highlights.ts` (zustand + AsyncStorage, key `daily-keruv/highlights`, on-device): add, update note/colour, delete, toggle `shared` (only the flag; syncing is task 069), selectors by ref and by book, newest first. Store tests.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/highlights.ts, src/state/highlights.ts, src/lib/__tests__/highlights.test.ts, src/state/__tests__/highlights.test.ts

## Out of scope
- Any UI (068). Partner sync (069).
