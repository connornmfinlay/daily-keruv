# Siddur: action marks, round 2 (Me'ein Shalosh, mayim acharonim, Torah reading, Birkat Kohanim, lulav)
Status: done

## Goal
Task 083 left these unresearched (see .work/research/siddur-actions.md and the notes in
.work/tasks/083-action-markers-all-services.md). Research and add sourced marks, the same way as 083:
- Me'ein Shalosh (sit, as for Birkat HaMazon, if a source says so).
- Mayim acharonim before Birkat HaMazon (if the siddur has an anchor for it).
- Torah reading (Monday/Thursday, Rosh Chodesh): the congregation's actions the siddur text anchors, e.g.
  standing / looking at the scroll at "Vezot haTorah" (hagbaha), bowing at "Gadlu", the oleh's actions around
  the blessings.
- Birkat Kohanim in the repetition (what the congregation does: face the kohanim, don't look at their hands,
  answer Amen), both nusachs.
- Hallel on Sukkot: waving the lulav (Rema for Ashkenaz; the Arizal order for Edot), only if the siddur text
  gives clear anchors ("Hodu", "Ana").

## Acceptance criteria
- Every new mark has a `source` checked against the actual text on Sefaria (`node scripts/sefaria-text.mjs`;
  Ben Ish Chai refs are `Ben Ish Hai, Halachot 1st Year, <Parasha> <n>`). Say "a custom" where the source
  says minhag. Where practice varies, say so. Never invent a source; leave an action out if none is found and
  record why.
- Anchors verified against the real text (`scripts/dump-siddur-text.mjs`), with the fixture and expectations in
  src/lib/__tests__/siddurActions.test.ts extended to cover each new mark.
- Add rows to .work/research/siddur-actions.md (new section "Round 2 (task 089)").
- Do not add marks inside Me'ein Shalosh's occasion lines (task 088 is splitting them); marks before or after
  that paragraph are fine.
- `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/content/siddur/actionMarks.json, src/lib/__tests__/siddurActions.test.ts and its fixture,
  .work/research/siddur-actions.md

## Out of scope
- Changing the mark mechanism or UI.

- NOTE: Round 2 marks added (14); left out with reasons: Ashkenaz mayim acharonim (no sourced anchor), Gadlu bow (no source), standing for the reading (varies), Gomel. Lulav marks show whenever Hallel is shown, worded 'On Sukkot:'.
