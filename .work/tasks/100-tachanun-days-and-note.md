# Siddur: Tachanun only on the right days, with a note saying why
Status: done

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

- NOTE: verify Tachanun days against sources (checked on Sefaria 2026-10-22): SA OC 131:4 (mourner, chatan, brit), 131:6-7 + Rema (RC, Chanukah, Tu B'Av, Tu BiShvat, Purim, Lag BaOmer, Erev RH/YK, Nisan, Tisha B'Av, YK-Sukkot, Sivan), 267:1 (Erev Shabbat Mincha), 429:2, 552:12, 559:4, 581:3, 604:2, 693:3, 697:1; MB 131:32-36, 493:9; Kaf HaChaim 131:98, 101, 107.

- NOTE: verify customs that vary (common custom followed): Sivan to 12 Sivan both traditions (Rema 494:3 says to 8 Sivan); no Tachanun to end of Tishrei both (many Ashkenazim resume after Isru Chag); Pesach Sheni omitted both, Mincha of 13 Iyar said by Ashkenazim (no MB source, luach custom) but omitted by Sephardim (Kaf HaChaim 131:101 general rule).

- NOTE: verify Lamenatzeach: Ashkenaz omitted on RC, Chanukah, Purim/Shushan Purim, 14-15 Adar I, Erev Pesach, Chol HaMoed (no explicit MB source found; universal siddur rubric), Erev YK, Tisha B'Av (MB 131:35, Rema 429:2, 559:4, 604:2, 693:3, SA 697:1); Isru Chag not omitted (some do). Edot: tied to Tachanun (Kaf HaChaim 131:37, 602:12, and the source's own note in Weekday Shacharit, Ashrei seg 5).

- NOTE: verify Avinu Malkeinu: Ashkenaz now also at Shacharit on public fasts (source rubric in Avinu Malkenu seg 1), and at Shacharit of Erev YK on a Friday (Rema 604:2); Edot unchanged (Ten Days with Tachanun); Sephardi Erev YK custom (Kaf HaChaim 604:25) not checked further.

- NOTE: verify Yom HaAtzmaut and Yom Yerushalayim are not modelled (communities differ); the siddur note says so and suggests asking a rabbi. House of mourning, chatan and brit are not modelled either.
- NOTE: verify: Mincha of 8 Tishrei now says Tachanun (before this task it was omitted), per MB 131:33 / Kaf HaChaim 131:101.
- NOTE (orchestrator): Edot Ashrei segments 5-6 checked live on 2026-10-22: 5 = the source's instruction "on a day without Tachanun skip Lamenatzeach", 6 = Lamenatzeach.
