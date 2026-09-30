# Kavanah path: Kavanah in everyday mitzvot
Status: todo

## Goal
A new Kavanah learning path (brief feature 14, a flagship area), as bundled bilingual content in
`src/content/kavanah/everyday.json`, same `Path` shape as src/content/kavanah/foundations.json (read it first for
tone, length and block usage; types in src/lib/kavanah.ts). Task 093 adds the multi-path registry; this task only
writes the content and a test.

Scope of this path: bringing intention beyond prayer: Shabbat (zachor/shamor, preparing with intention), food and brachot before and after eating, kashrut as mindfulness, between people (chesed, tzedakah, guarding speech), and the home as a mikdash me'at (shalom bayit, mezuzah, hospitality). Keep it relevant to a couple without assuming their status.

## Acceptance criteria
- 3–4 units, 10–14 lessons in all, ~5 minutes each, `xp: 20`. Each lesson mixes blocks: text, at least one
  `source` (real quote with a Sefaria-style `ref`), a `reflect` prompt, a `practice` for today, and a
  `quiz` where it fits. Path id `everyday`; lesson ids prefixed `everyday-` (unique).
- **Accuracy over invention** (docs/PRODUCT.md): every `source` block's ref must exist and the quote must match
  the text. Check each with `node scripts/sefaria-text.mjs "<ref>" he` (and `en`); use `sefaria-grep.mjs` to
  find a line. Hebrew quotes are the source's words (nikud optional); English is a faithful translation or a
  freely licensed one. Where practice differs (Ashkenazi/Sephardi), say so; suggest asking a rabbi where apt.
  Never fabricate halacha or quotes.
- Tone: warm, beginner-friendly, for a couple growing closer to Judaism; never preachy or guilt-inducing.
  Full Hebrew and English for every string.
- Set `relatedPrayer` (a SiddurSectionId from src/lib/siddur.ts) on lessons about a specific prayer.
- A test in src/lib/__tests__/kavanah-everyday.test.ts that loads the JSON, checks the shape (every block has both
  languages, quiz answer in range, ids prefixed and unique, relatedPrayer is a valid section id).
- Record every source checked in `.work/research/kavanah-everyday.md` (ref → verified, with the Hebrew quoted).
- Do not edit src/lib/kavanah.ts or any UI (093 does). `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/content/kavanah/everyday.json, src/lib/__tests__/kavanah-everyday.test.ts, .work/research/kavanah-everyday.md
