# Verify the older "NEEDS SEFARIA" content sources
Status: done

## Goal
Clear the Sefaria part of the double-check batch in .work/HANDOFF.md ("Double-check batch"). This machine
reaches Sefaria and Wikisource (`node scripts/sefaria-text.mjs "<ref>" he|en`, curl for the v3/v2 APIs).
Covers the `- NOTE:` source items in these task files and the content they point at:
021 (Shabbat/Kashrut guide sources), the Kashrut guide expansion (7 topics), 028 (siddur kavanah-note sources),
033 (parsha recap refs and attributed ideas), 035 (holidays guide seif-level sources), 019 (the OC 61:5
paraphrase), 026 (the Metsudah CC-BY credit line matches Sefaria's version/licence).

## Acceptance criteria
- Each cited ref exists and says what the content says. Fix wrong refs/wording in the bundled JSON
  (src/content/*.json, src/content/siddur/kavanahNotes.json, src/content/parsha/*); keep both languages in step
  and the warm, beginner tone; "ask a rabbi" where practice varies. Never invent a source: if none supports a
  claim, soften or remove it and say so.
- Write .work/research/content-verification.md: per item, verified / corrected (old → new) / removed.
- Do not touch src/content/siddur/actionMarks.json or amidahNotes.json (task 086 has those).
- `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/content/{shabbatGuide,kashrutGuide,kashrutQuestions,holidays}.json, src/content/parsha/*,
  src/content/siddur/kavanahNotes.json, src/content/kavanah/foundations.json, app/about.tsx (credit line only)

## Out of scope
- Siddur structure refs (023/025/032 books) — a later task. Device testing.
