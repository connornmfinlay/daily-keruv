# Verify the siddur action-mark and Basic-mode cue sources against Sefaria
Status: done

## Goal
Accuracy over invention (docs/PRODUCT.md). Tasks 079, 082, 083 cited sources partly from memory. This machine
reaches Sefaria (`node scripts/sefaria-text.mjs "<ref>" he`, and the v3 API with `curl`). Check every `source`
in src/content/siddur/actionMarks.json and the Basic-mode cues in src/content/siddur/amidahNotes.json
(SA OC 61:5, 61:13, 131:1 + Rema were flagged).
Tip: Ben Ish Chai on Sefaria is `Ben Ish Hai, Halachot 1st Year, <Parasha> <n>` (v3 URL with underscores);
Kitzur is `Kitzur Shulchan Arukh <siman>:<seif>`; MB is `Mishnah Berurah <siman>:<sk>`.

## Acceptance criteria
- For each distinct source string, fetch the text and confirm it says what the mark's `action` says (the
  action, and whether it is law or custom). Fix wrong siman/seif numbers; soften wording ("a custom") where the
  source calls it a minhag; remove a mark only if no source supports it (say which in the research file).
- Record results in a new section "Verification (task 086)" in .work/research/siddur-actions.md: one row per
  source → verified / corrected (old → new) / removed, with a short Hebrew quote for corrected ones.
- Do not change anchors or add new marks. `scripts/check.sh` prints `CHECK: PASS` (update the expectations in
  src/lib/__tests__/siddurActions.test.ts only if a mark is removed).

## Files likely touched
- src/content/siddur/actionMarks.json, src/content/siddur/amidahNotes.json, .work/research/siddur-actions.md

## Out of scope
- New marks (Me'ein Shalosh, Torah reading, etc. come in a later task).
