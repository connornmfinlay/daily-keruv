# Siddur: show the lulav marks only on Sukkot
Status: done

## Goal
Task 089 added lulav-waving marks in Hallel (ids in src/content/siddur/actionMarks.json with text starting
"On Sukkot:"). They show whenever Hallel is shown (Rosh Chodesh, Chanukah, Chol HaMoed Pesach), which is
clutter. Let a mark carry a calendar condition.

## Acceptance criteria
- `ActionMark` (src/lib/siddurActions.ts) gets an optional condition, e.g. `when?: 'sukkot'` (keep it a small
  closed union), and `withActionMarks` takes today's flags (or the condition's value) and skips marks whose
  condition is false. The caller (siddurReader / the service builder) passes it from `SiddurFlags`
  (src/lib/siddurFlags.ts); add a `sukkot` flag if none exists: true on the days of Sukkot when the lulav is
  taken, i.e. 15–21 Tishrei (Hoshana Rabbah included, Shemini Atzeret/Simchat Torah not). On Shabbat the
  app is closed anyway, so no special case.
- The lulav marks get `"when": "sukkot"`; drop the "On Sukkot: " prefix from their en/he text since it now
  only shows on Sukkot.
- Tests: the flag on 15 and 21 Tishrei true, 22 Tishrei and Rosh Chodesh false; lulav marks placed on a Sukkot
  day and absent on Rosh Chodesh. Existing expectations in src/lib/__tests__/siddurActions.test.ts updated.
- `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/lib/siddurActions.ts, src/lib/siddurFlags.ts, src/lib/siddurReader.ts (or wherever withActionMarks is
  called), src/content/siddur/actionMarks.json, tests
