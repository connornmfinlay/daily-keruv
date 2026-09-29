# Siddur: fix the insert-rule false positives and the misaligned English that validation found
Status: done
Blocked by: 056 (same content files)

## Goal
Task 055's live validation (`.work/research/siddur-validation.md`) found real display bugs. Fix them, then re-run the live suite (`SIDDUR_LIVE=1 npx jest src/__tests__/siddurLive.test.ts`) and commit the refreshed report.

## Acceptance criteria
- Edot rule false positives, each fixed with a regression test on the real segment (add samples to `src/lib/__tests__/fixtures/siddur-rule-samples.json`):
  - Shacharit: the Ya'aleh V'Yavo rule also hides segment 73, the "בראש חודש אומרים כאן הלל" note. That note must show on every day Hallel is said (or always) — not be hidden by Ya'aleh V'Yavo.
  - Mincha: the Aneinu rule matches segment 27 (Nachem, Tisha B'Av only) and 52 (a Mincha Ketana note). Nachem must show only on Tisha B'Av (add a `tishaBav` flag if needed); the Mincha Ketana note is not an insert.
  - Arvit: the Aneinu rule matches segments 27–28 (the Tisha B'Av Aneinu "some say"): show only on Tisha B'Av, or leave to the reader as a note; decide and justify.
- English that does not line up with the Hebrew (check 8: segment counts differ). For every listed section (Ashkenaz Blessings on Food and Tefilat HaDerech; Edot Pesukei D'Zimra, Amidah ×2, Vidui ×2, Ashrei, Aleinu ×3, Blessings on Food, Tefilat HaDerech): find where the English drifts. Fix alignment where a clear rule exists (e.g. the English merges/omits known segments: add a per-section `enMap`/offset table or align by leading `<small>`/`<b>` markers). Where it cannot be aligned reliably, mark the section `hebrewOnly` (missing English is fine per the brief). Never show English next to the wrong Hebrew. Add a test that asserts, for each section, either counts are reconciled or the section is Hebrew-only.
- Ashkenaz Blessings on Food and Tefilat HaDerech: `<em>` is handled by `parseSegment` like `<i>` (test).
- Ashkenaz Hallel: pin the Hebrew version per leaf so one source is used (Daat for the opening blessing only if Metsudah lacks it; note the licence).
- The live suite passes, the report is refreshed and shows no Edot false positives and no unexplained count differences.
- `scripts/check.sh` passes.

## Files likely touched
- src/content/siddur/edot.ts, src/content/siddur/ashkenaz.ts, src/lib/siddur.ts, src/lib/siddurFlags.ts, src/lib/siddurText.ts, src/lib/siddurReader.ts, src/lib/__tests__/*, .work/research/siddur-validation.md

## Out of scope
- New sections (060/061).

- NOTE: The 4 check-4 order warnings from 056's new sections were resolved by adding documented ORDER_EXCEPTIONS (Ashkenaz RC Musaf, Mincha Half Kaddish, Edot Rosh Hodesh closing sections), at the orchestrator's request.

- NOTE: Also fixed: the chazan's Aneinu ending (Edot Shacharit 17, Mincha 16, 'ברוך אתה יהוה העונה לעמו ישראל') showed every day, since the old matchHe missed 'לעמו ישראל'.
- NOTE: Check 5 warns on Edot mincha/vidui rule 1-10 (segment 1 is the plain heading "וידוי", not an instruction). Harmless; follow-up if the check is tightened.
