# Siddur calendar flags (pure lib)
Status: done
Blocked by: 005

## Goal
The calendar-aware part of the daily siddur (docs/PRODUCT.md → Siddur): for a given day/time and location, which inserts and variations apply. Offline, via @hebcal/core.

## Acceptance criteria
- `src/lib/siddurFlags.ts` (no React): `getSiddurFlags(date: Date, loc: Loc, tradition: 'ashkenazi'|'sephardi', service: 'shacharit'|'mincha'|'maariv'|'birkatHamazon') → SiddurFlags` with:
  - `yaalehVeyavo` (Rosh Chodesh, Chol HaMoed), `alHanissim: 'chanukah'|'purim'|null` (Purim also Shushan Purim in Jerusalem-like walled cities is OUT of scope: use regular Purim; note it), `hallel: 'full'|'partial'|null`, `tachanun: boolean` (skipped on Rosh Chodesh, Nisan, Chanukah, Tu BiShvat, Purim/Shushan Purim, Pesach Sheni, Lag BaOmer, Sivan 1–12 (Ashkenazi custom; note variance), Tisha B'Av, Tu B'Av, Erev Rosh Hashana, Erev Yom Kippur to end of Tishrei, and at Mincha of the day before these; not said at Maariv at all), `rainPhrase: 'mashivHaruach'|'moridHatal'`, `rainRequest: 'tenTalUmatar'|'tenBeracha'` (Israel: from 7 Cheshvan; diaspora: from Dec 4/5 per hebcal-compatible rule, until Pesach), `aseretYemeiTeshuva: boolean`, `aneinu: boolean` (public fast days; at Mincha for individuals, per common practice), `omerDay: number|null` (Maariv counts the next evening's day — for Maariv return the day being counted that night), `isRestDay: boolean`.
  - Where Ashkenazi/Sephardi practice differs (e.g. Hallel on Rosh Chodesh partial for both but bracha differs; Sephardim say Tal in summer — Nusach Ashkenaz outside Israel often omits Morid HaTal), encode it and cite the difference in a comment.
- Unit tests over known 5786/5787 dates: Rosh Chodesh, Chanukah, Purim, Chol HaMoed Pesach, Omer day 33, 10 Tevet (fast), Aseret Yemei Teshuva, a plain weekday; Israel vs diaspora rain request boundaries.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/siddurFlags.ts, src/lib/__tests__/siddurFlags.test.ts

## Out of scope
- Siddur text, UI.

- NOTE: Beyond listed fields: added hallelBracha (Sephardim no bracha on partial Hallel), rainPhrase may be null (Nusach Ashkenaz diaspora omits Morid HaTal), Yaaleh Veyavo also true on Yom Tov, Tachanun also omitted on Purim Katan, Sephardi Hallel at Seder-night Maariv. Not modelled: Shushan Purim in walled cities, Yom HaAtzmaut/Yerushalayim. Exported dayIn from calendar.ts for reuse.
