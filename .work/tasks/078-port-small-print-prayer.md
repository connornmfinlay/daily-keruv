# Port: small-print prayer text shows as prayer, not instructions
Status: done

## Goal
Port from branch `siddur-minimal-english-instructions` (commit 632c4be; task files 059-edot-kaddish-small.md and the Omer-label part of
060-yaaleh-variants.md there). User: the Sephardi Kaddish showed small and grey, and "the silent sentence said
straight after Shema Yisrael [Baruch Shem] is not in the Shema" (it was hidden behind "Show note").

## Acceptance criteria
- Bring over the parser changes in `src/lib/siddurText.ts` (a bold word opening a line, or after a short
  "label:", marks the surrounding `<small>` as prayer text; `quietLine` for Baruch Shem; genuine small
  instructions such as [אמן], verse refs, "ימשמש…", "יפסע…", Omer date labels stay muted), plus
  `scripts/scan-siddur-small.mjs` and the tests with real segment HTML.
- Main has changed the siddur display since (its tasks 057 amidah notes, 059 `heEnInstructions` layout, 062
  Edot fixes): make sure `heEnInstructions` still swaps real Hebrew instructions for English ones and
  does NOT treat the now-prayer small text as an instruction. Add a test for that.
- Run the scan (network) comparing main's parser with the new one over both nusachs and list any segment
  that flipped from instruction to prayer but is really an instruction; fix those.
- Baruch Shem is visible as prayer text right after Shema Yisrael in Shacharit, Maariv and Kriat Shema al
  HaMita, both nusachs. `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/lib/siddurText.ts, src/lib/siddurReader.ts, scripts/scan-siddur-small.mjs, tests
- NOTE: Scan run 2026-09-30, live Sefaria, both nusachs (Ashkenaz + Edot HaMizrach), with `node --experimental-strip-types scripts/scan-siddur-small.mjs all <cacheDir> --compare` (main's parser vs the new one): 123 segments flipped from instruction to prayer (7 Ashkenaz, 116 Edot: Kaddish, Kedushah, Anenu, Al HaNissim, Hallel, L'shem Yichud, Baruch Shem, etc.). All checked by hand; three had real instructions left unmarked inside prayer small print, now fixed by `markInlineInstructions` (siddurText.ts) and tested: "שתי פעמים" (Edot Arvit, Barchu 4; also Birkat HaLevana 8), "(ב' פעמים)" and "יש אומרים נוסך קצרה" (Edot Counting of the Omer 2). None left.
- NOTE: Baruch Shem live HTML checked 2026-09-30. Ashkenaz Shacharit Shema 5, Maariv Shema 5 and Kriat Shema al HaMita 6 all use the same form `<small>בָּרוּךְ שֵׁם …:</small>`. Edot has three forms: Shacharit Shema 12 has `<small><small>בלחש:</small> בָּרוּךְ, …</small>`; Arvit Shema 6 has the label unmarked inside one `<small>`; Bedtime Shema 10/29 has a double space and "שֵּׁם". `quietLine` handles all of them: each is `text` with only "בלחש:" muted. The two Edot variants are added as test cases.
