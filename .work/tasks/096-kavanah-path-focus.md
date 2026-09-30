# Kavanah path: Focus and presence
Status: done

## Goal
A new Kavanah learning path (brief feature 14, a flagship area), as bundled bilingual content in
`src/content/kavanah/focus.json`, same `Path` shape as src/content/kavanah/foundations.json (read it first for
tone, length and block usage; types in src/lib/kavanah.ts). Task 093 adds the multi-path registry; this task only
writes the content and a test.

Scope of this path: practical kavanah: preparing a time and place (Mishnah Berakhot 5:1, the early pious waited an hour), knowing before Whom you stand (Berakhot 28b), slowing down, handling wandering thoughts (Rambam Hilchot Tefillah 4:15-16, SA OC 98:1), understanding the words / praying in a language you understand (SA OC 101:4), praying from the heart and in your own words (hitbodedut as a practice, noted as a Chassidic custom), and gentle ways to start again after a distracted day.

## Acceptance criteria
- 3–4 units, 10–14 lessons in all, ~5 minutes each, `xp: 20`. Each lesson mixes blocks: text, at least one
  `source` (real quote with a Sefaria-style `ref`), a `reflect` prompt, a `practice` for today, and a
  `quiz` where it fits. Path id `focus`; lesson ids prefixed `focus-` (unique).
- **Accuracy over invention** (docs/PRODUCT.md): every `source` block's ref must exist and the quote must match
  the text. Check each with `node scripts/sefaria-text.mjs "<ref>" he` (and `en`); use `sefaria-grep.mjs` to
  find a line. Hebrew quotes are the source's words (nikud optional); English is a faithful translation or a
  freely licensed one. Where practice differs (Ashkenazi/Sephardi), say so; suggest asking a rabbi where apt.
  Never fabricate halacha or quotes.
- Tone: warm, beginner-friendly, for a couple growing closer to Judaism; never preachy or guilt-inducing.
  Full Hebrew and English for every string.
- Set `relatedPrayer` (a SiddurSectionId from src/lib/siddur.ts) on lessons about a specific prayer.
- A test in src/lib/__tests__/kavanah-focus.test.ts that loads the JSON, checks the shape (every block has both
  languages, quiz answer in range, ids prefixed and unique, relatedPrayer is a valid section id).
- Record every source checked in `.work/research/kavanah-focus.md` (ref → verified, with the Hebrew quoted).
- Do not edit src/lib/kavanah.ts or any UI (093 does). `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/content/kavanah/focus.json, src/lib/__tests__/kavanah-focus.test.ts, .work/research/kavanah-focus.md
