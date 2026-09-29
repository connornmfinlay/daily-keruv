# Highlights and notes: word-level highlighting in every reader, notes list
Status: done
Blocked by: 065, 067

## Goal
User request (2026-09-29), decided: word/phrase highlighting (long-press a word to start, tap another word to end), colours gold/blue/green, optional note; in all Learn books (BookReader) and the Tanakh chapter reader; a notes section in Learn.

## Acceptance criteria
- `ReadingText` gains an optional `anchorBase: { ref, segmentOffset, bookId }` (segment indexes relative to the unit, since chunks start mid-unit). When given, each segment renders word-by-word using `tokenizeSegment` (keep run styles: bold, instruction, Rema box) with existing highlights painted from `rangesForSegment` (theme-aware colours, readable in dark mode, contrast test).
- Interaction: long-press a word → selection starts (word marked); tap another word in the same segment and language → the range is selected (tap the same word = one word); a small action bar appears: colour dots, "Add note", "Cancel". Tapping an existing highlight opens it: edit note, change colour, delete, and (after 069) share. Selection across segments is not supported (say so in a hint). Haptic tick on start (existing haptics helper).
- Note editor: a bottom sheet / modal with a multiline TextInput (RTL-aware), save/cancel; a small ✎ marker after highlighted spans that have notes; tapping it opens the note.
- Wire it into `BookReader` (all books) and the 065 chapter reader. Performance: word-splitting only in readers with `anchorBase`; memoise per segment; a Psalms 119 chapter must stay responsive (test render time is not required, but avoid re-tokenising on every render).
- Notes screen `app/notes.tsx`, linked from a "My notes" card in the Learn tab: highlights grouped by book, newest first, each showing the quote, colour and note; tap → opens the reader at that place (Tanakh chapter route or the book reader at the unit); orphaned anchors listed with "text changed" label; search box filtering quote/note text. Empty state explains how to highlight.
- Full en/he i18n; accessibility labels on word targets are not needed per word (performance), but the action bar and sheet are labelled.
- Tests: component tests for select → colour → note saved in store; existing highlight rendered; notes screen lists and navigates; Rema gloss segments still render.
- `scripts/check.sh` passes.

## Files likely touched
- src/components/learn/ReadingText.tsx, src/components/learn/BookReader.tsx, src/components/learn/HighlightBar.tsx (new), src/components/learn/NoteSheet.tsx (new), app/tanakh/[book]/[chapter].tsx, app/notes.tsx, app/(tabs)/learn.tsx, app/_layout.tsx, src/i18n/en.json, src/i18n/he.json, tests

## Out of scope
- Partner sharing (069). Highlighting in the siddur.

- NOTE: Opening a note scrolls to the chunk/chapter but not to the verse itself; a scroll-to-segment could follow. Share action in the note sheet waits for 069.
