# Learn: Tanakh study — browse Torah, Nevi'im, Ketuvim by chapter
Status: done

## Goal
User request (2026-09-29): a Tanakh study section in the Learn tab where you can study the Torah, Nevi'im and Ketuvim. Decided with the user: chapter by chapter (this task) plus an optional daily bite-sized track (task 066).

## Acceptance criteria
- Bundled catalogue `src/content/tanakh.ts` (titles and chapter counts only, no text): the 39 Sefaria books in their order — Torah (Genesis…Deuteronomy), Prophets (Joshua…Malachi, 21), Writings (Psalms…II Chronicles, 13) — with Hebrew names (בראשית … דברי הימים ב), section (torah/neviim/ketuvim) and chapter count. Verify every count live against `https://www.sefaria.org/api/v2/raw/index/<Title>` once (script or test note) and record it.
- Versions: Hebrew `Miqra according to the Masorah` (CC-BY-SA), English `The Holy Scriptures: A New Translation (JPS 1917)` (PD) — reuse the constant already in `src/content/books.ts` (Tanakh versions for the parsha). Credits already cover them; extend the About "books" credit line to say Tanakh study, en+he.
- Learn tab (`app/(tabs)/learn.tsx`): a new "Tanakh" card above "Books" showing "Continue: <book> <chapter>" (last chapter opened) and a button to browse.
- Screens (expo-router): `app/tanakh/index.tsx` with a three-way switch Torah / Nevi'im / Ketuvim (same switch style as the Guide tab) listing books with a progress ring (chapters read / chapters); `app/tanakh/[book].tsx` a grid of chapter numbers (Hebrew letters in he UI via gematriya) with read chapters marked; `app/tanakh/[book]/[chapter].tsx` the chapter reader.
- Chapter reader: fetch `<Book> <chapter>` through the existing text store (cache cap, rest-window guard, offline once cached), render with `ReadingText` (so layout, nikud, fonts apply; hide cantillation as it does now), verse numbers shown (Hebrew letters / digits by language), "Mark as read" button (XP like other reading via the existing progress/XP path; no XP double-count on re-marking), previous/next chapter navigation across book boundaries, prefetch the next chapter.
- State `src/state/tanakh.ts` (zustand + AsyncStorage, on-device): read chapters per book, last opened {book, chapter}. Pure helpers in `src/lib/tanakh.ts` with unit tests (next/prev across books, progress fractions, section of a book).
- Full en/he i18n; RTL correct. Screen tests: browse → book → chapter renders mocked text; mark as read updates the ring.
- `scripts/check.sh` passes.

## Files likely touched
- src/content/tanakh.ts, src/lib/tanakh.ts, src/state/tanakh.ts, app/tanakh/*, app/(tabs)/learn.tsx, app/_layout.tsx (stack routes), src/i18n/en.json, src/i18n/he.json, app/about.tsx strings, tests

## Out of scope
- The daily bite-sized Tanakh track (066). Highlights and notes (067/068). Commentaries.

- NOTE: Chapter counts verified live 2026-09-29 against Sefaria raw index: 39 books, 0 mismatches (node scripts/verify-tanakh.mjs). Joel 4 / Malachi 3 follow Hebrew numbering; JPS 1917 on Sefaria uses the same (Joel 4 fetched with both versions, 21 verses).
