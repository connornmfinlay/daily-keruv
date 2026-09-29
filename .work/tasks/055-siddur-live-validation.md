# Siddur text validation suite (live Sefaria, opt-in)
Status: done

## Goal
User request (2026-09-29): "run extra validation on the text". Add an opt-in live test suite that fetches every siddur ref for both nusachim from Sefaria and checks the structure and inserts against the real text, plus an always-on offline structure test. It REPORTS problems; it does not fix content (other tasks do that).

## Acceptance criteria
- `src/__tests__/siddurLive.test.ts`: skipped unless `SIDDUR_LIVE=1` (use `describe.skip` otherwise). Uses global `fetch` + `fetchText` from `src/services/sefaria.ts` with `allRequests(nusach)` (raw). Cache responses under `node_modules/.cache/siddur-live/` so re-runs are fast. Checks, per nusach:
  1. Every request returns 200 with non-empty Hebrew, and English unless the section is `hebrewOnly`.
  2. The returned `heVersion`/`enVersion` equal the requested titles (no silent fallback to a default version); where a section asks for '' (Sefaria default), record the version actually served.
  3. Licence of every served version is one of CC0, CC-BY, CC-BY-SA, Public Domain.
  4. Section order: within each service, sections appear in the same relative order as in the Sefaria index (`https://www.sefaria.org/api/v2/raw/index/<Title>`, walk `schema.nodes` depth-first). Allow an explicit, commented exceptions list (e.g. Ashkenaz Avinu Malkeinu before Vidui; Kedushah before Holiness of God) — each exception must say why.
  5. Ashkenaz numbered segment rules: each rule's first segment is an insert heading/instruction (starts with `<small>` or matches the insert's known opening words); print the first 40 normalised chars of each ruled segment in the report.
  6. Edot text rules: each `matchHe` rule matches at least one segment in each Amidah where that insert exists (Shacharit/Mincha/Arvit), and report every matched segment so false positives are visible.
  7. Each weekday Amidah (both nusachim, 3 services) contains the 19 blessing endings in order (match normalised `ברוך אתה יהוה` + ending words, e.g. `מגן אברהם`, `מחיה המתים`, `האל הקדוש`, `חונן הדעת`, `הרוצה בתשובה`, `חנון המרבה לסלוח`, `גואל ישראל`, `רופא חולי עמו ישראל`, `מברך השנים`, `מקבץ נדחי עמו ישראל`, `מלך אוהב צדקה ומשפט`, `שובר איבים ומכניע זדים`, `משען ומבטח לצדיקים`, `בונה ירושלים`, `מצמיח קרן ישועה`, `שומע תפלה`, `המחזיר שכינתו לציון`, `הטוב שמך ולך נאה להודות`, `המברך את עמו ישראל בשלום`; allow spelling variants). The Name must be matched in every Kabbalistic form (normalise via `normalizeDivineName` first).
  8. Markup: list any HTML tag other than b, i, small, big, br, sup, span, and any undecoded entity left after `parseSegment`; list sections whose he/en segment counts differ.
- The suite writes a markdown report to `.work/research/siddur-validation.md` (summary table + details per failure) and fails only on checks 1–3, 6 (no match) and 7; the rest are warnings in the report.
- Offline test `src/__tests__/siddurStructure.test.ts` (always runs): section ids are unique per service; every ref starts with the nusach's title; every numbered rule has `segment <= to`; `allRequests` has no duplicates.
- Run it once with `SIDDUR_LIVE=1 npx jest src/__tests__/siddurLive.test.ts` and commit the report. Summarise the failures found as `- NOTE:` lines here.
- `scripts/check.sh` passes (the live suite is skipped there).

## Files likely touched
- src/__tests__/siddurLive.test.ts, src/__tests__/siddurStructure.test.ts, .work/research/siddur-validation.md

## Out of scope
- Fixing siddur content or rules (report only).

- NOTE: Live run 2026-09-29: checks 1-3, 6, 7 pass for both nusachim (report: .work/research/siddur-validation.md). Warnings below.

- NOTE: Check 4 (order): Ashkenaz Shacharit asherYatzar and elokaiNeshama are out of Sefaria index order (index puts them before Tzitzit / Torah Blessings); relevant to task 056 (Shacharit order).

- NOTE: Check 6 false positives: Edot Shacharit Ya'aleh V'Yavo rule also hides seg 73 (note 'on Rosh Chodesh say Hallel here'); Edot Mincha Aneinu rule also matches seg 27 (Nachem, Tisha B'Av only) and seg 52 (Mincha Ketana note); Edot Arvit Aneinu rule matches segs 27-28 (Tisha B'Av 'yesh omrim' Aneinu).

- NOTE: Check 8: Ashkenaz brachot and tefilatHaderech (Daat he + CC0 en) contain <em> tags and he/en segment counts differ (7/2, 6/1); Edot he/en counts differ in 11 sections (pesukeiDezimra, all 3 Amidot, vidui, ashrei, aleinu, brachot, tefilatHaderech).

- NOTE: Hallel (Ashkenaz, versions he='') is served in mixed versions: Daat for the opening berakhah, Metsudah (full title 'The Metsudah siddur: a new linear siddur...', CC-BY) for the psalms and closing berakhah. Edot Amidah ending is 'shover oyvim umachnia minim' (allowed as a variant).

- NOTE: jest-expo replaces global fetch with Expo's native-backed fetch (no status under Jest), so the live suite fetches via Node's own fetch in a child process.
