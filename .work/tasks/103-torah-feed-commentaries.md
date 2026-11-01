# Torah feed: commentaries on tap
Status: todo

## Goal
On each verse card, a "Commentary" button opens a sheet with what the classic commentators say on that verse.

## Acceptance criteria
- Commentators and versions, free licences only (checked on Sefaria 2026-11-01):
  - Rashi: Hebrew + English "Pentateuch with Rashi's commentary by M. Rosenbaum and A.M. Silbermann" (Public Domain).
  - Ramban: Hebrew "Vocalized Edition" (CC0) + English "Sefaria Community Translation" (CC0) where it exists.
  - Sforno: Hebrew "Vocalized Edition" (CC0) + English "Sefaria Community Translation" (CC0).
  - Ibn Ezra: Hebrew "Piotrkow, 1907-1911" (PD) + English "Sefaria Community Translation" (CC0).
  Verify each version title and its coverage with `scripts/sefaria-text.mjs` before building; drop any that
  don't cover the Torah, and show Hebrew only where no free English exists.
- Fetched per chapter through the text store (cached), only when the sheet is opened; tabs per commentator,
  Rashi first; "No comment on this verse" when empty.
- Credits for each version in About.
- Tests; `scripts/check.sh` passes.

## Out of scope
- AI insights (104).
