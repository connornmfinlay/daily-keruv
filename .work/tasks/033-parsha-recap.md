# Parsha of the week: recap + explanation
Status: todo
Blocked by: 005, 026

## Goal
docs/PRODUCT.md feature 5: a recap and a beginner-friendly explanation of the weekly parsha, offline and small.

## Acceptance criteria
- `src/content/parsha/*.json` — one small file per parsha (54, including combined-parsha handling done in code): `{ id (hebcal name), titleEn, titleHe, recapEn, recapHe (4–6 sentences each), themes: [{en,he}] (2–3 short "big ideas"), questionEn, questionHe (a discussion question for the couple), refs: string[] (Sefaria-style chapter/verse ranges) }`. Accurate plot summaries of the Torah text only; any interpretive idea attributed ("Rashi explains…") only if well known and correct, else phrased as a question. Loaded lazily per parsha (dynamic require map), not all into memory.
- Combined parshiot (e.g. Vayakhel-Pekudei): show both recaps.
- `app/parsha.tsx` (from the Home parsha card): title, Hebrew date range of the week, recap, themes, couple discussion question, and "Read it" linking to the first aliyah text via the book reader/text store when available.
- Content test: all 54 present, en+he everywhere, ids match hebcal parsha names; render test.
- `scripts/check.sh` passes. List any uncertain interpretive statements as `- NOTE: verify`.

## Files likely touched
- src/content/parsha/*.json, src/lib/parsha.ts, app/parsha.tsx, src/components/ParshaCard.tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Haftarah, audio.
