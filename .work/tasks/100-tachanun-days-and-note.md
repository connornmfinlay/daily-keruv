# Siddur: Tachanun only on the right days, with a note saying why
Status: todo

## Goal
User request (2026-10-22): "add a note and make sure that tachanun is only displayed on days that it is supposed to be displayed". Audit the Tachanun calendar against sources for both traditions, fix what is wrong, and show a short note in the siddur where Tachanun would be.

## Acceptance criteria
- **Audit `tachanun()` / `isFestiveForTachanun()` in `src/lib/siddurFlags.ts`** (task 015 left it for a double-check), for Shacharit and Mincha, both Ashkenazi and Sephardi (the function currently has no tradition parameter: add one where customs differ). Check each against the Shulchan Aruch / Rema / Mishnah Berurah (Ashkenazi) and Yalkut Yosef / Kaf HaChaim (Sephardi). Cite each rule in a comment.
  - Shabbat and Yom Tov, and the Mincha before them; Rosh Chodesh and the Mincha before it.
  - All of Nisan (SA OC 429:2).
  - Pesach Sheni (14 Iyar) and Lag BaOmer (18 Iyar), including whether the Mincha before them is affected in each tradition.
  - 1 Sivan to after Shavuot: the Ashkenazi custom (to 12 Sivan, MB 494:8) vs Sephardi.
  - Tisha B'Av (SA OC 559:4) and the Mincha before it (Rema 552:12); Tu B'Av; Tu BiShvat.
  - Erev Rosh Hashana (Rema 581:3), and whether its Shacharit differs from Selichot.
  - Erev Yom Kippur (SA 604:2). From Yom Kippur to the end of Tishrei: the Ashkenazi custom (MB 131:35 and its sources) vs Sephardi.
  - Chanukah, Purim, Shushan Purim, Purim Katan (SA 697:1), and the Mincha before each.
  - Any day the current rules miss or over-include (e.g. the Mincha before Erev Rosh Hashana, the days after Isru Chag). Do not model Yom HaAtzmaut or Yom Yerushalayim (they vary by community); say so in the note.
- **Sections tied to Tachanun in `src/content/siddur/ashkenaz.ts` and `edot.ts`.** Check each condition:
  - Ashkenaz: Vidui, Tachanun parts, Mon/Thu additions, Mincha Tachanun.
  - Avinu Malkeinu: Ten Days and fasts, not when Tachanun is omitted; check Erev Yom Kippur and Friday.
  - Lamenatze'ach (Psalm 20): the Rema/MB list of days it is omitted is not the same as the Tachanun days. For example, it is said on Lag BaOmer, Tu B'Av, Tu BiShvat, Pesach Sheni and 9–12 Sivan, but omitted on Rosh Chodesh, Chanukah, Purim, Erev Pesach, Erev Yom Kippur, Tisha B'Av and Chol HaMoed. Give it its own condition (a new flag) with sources.
  - Edot: Vidui and Tachanun in Shacharit and Mincha.
  - The chest-striking triangles (`tachanunDay`).
  - Fix any mismatch.
- **Unit tests** for at least 25 dated cases across both traditions, Israel and diaspora, Shacharit and Mincha, including the edges listed above and ordinary weekdays (said). Add a table test that resolves each nusach's service and asserts the Tachanun sections are present or absent.
- **Note in the siddur:**
  - Where the Tachanun section(s) would be (Shacharit and Mincha, both nusachim), show one short instruction-style row.
  - When Tachanun is omitted, it gives the reason, e.g. "No Tachanun today: Rosh Chodesh" or "No Tachanun at this Mincha: Shabbat begins tonight". This needs a pure `tachanunReason(date, loc, tradition, service)` returning a reason key, en/he strings and a test.
  - When Tachanun is said, the note is one line at its start: it is skipped in a house of mourning, when a chatan is present in his week of celebration, or at a brit milah (SA OC 131:4), so ask your rabbi.
  - en/he, warm tone, and it respects the layouts (including Hebrew with English instructions).
- Record every source as `- NOTE: verify …` for the double-check batch.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/siddurFlags.ts, src/lib/siddur.ts (Condition key), src/content/siddur/ashkenaz.ts, src/content/siddur/edot.ts, src/lib/siddurReader.ts or a new src/lib/tachanun.ts, src/components/siddur/SiddurReader.tsx (note row), src/i18n/en.json, src/i18n/he.json, tests

## Out of scope
- Other siddur changes.
