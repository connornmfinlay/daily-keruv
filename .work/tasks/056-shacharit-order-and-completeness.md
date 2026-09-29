# Shacharit: correct order, missing sections, Tefillin and Tallit
Status: done

## Goal
User request (2026-09-29): "shacharit order needs fixed", "add prayer for tefillin", "make sure the siddur has everything in it". Make the weekday Shacharit of both nusachim follow the source siddur's order and include every weekday section the source has. Keep the rule: the order follows the Sefaria index of each siddur (Metsudah for Ashkenaz, Shaliehsaboo for Edot).

## Acceptance criteria
- Ashkenaz Shacharit (`src/content/siddur/ashkenaz.ts`), in this order (Sefaria node names under `Siddur Ashkenaz, Weekday, Shacharit, …`):
  Preparatory Prayers: Modeh Ani, Netilat Yadayim, Asher Yatzar, Elokai Neshama, Tzitzit, Torah Blessings, Torah Study, **Tallit**, **Tefillin**, Ma Tovu, Adon Olam, Yigdal, Morning Blessings, Akedah, Sovereignty of Heaven, Korbanot (leaves: Kiyor, Terumat HaDeshen, Korban HaTamid, Ketoret, Order of the Temple Service, Laws of Sacrifices, Baraita of Rabbi Yishmael, Kaddish DeRabbanan) → Pesukei Dezimra → Blessings of the Shema → Amidah (add the missing **Birkat Kohanim** node between Thanksgiving and Peace; keep Kedushah where it is) → Hallel → Avinu Malkeinu → Vidui → Tachanun parts → Half Kaddish → Torah Reading → Concluding Prayers: Ashrei, **Lamenatze'ach** (only when tachanun is said), Uva Letzion, **Rosh Chodesh Musaf** (`Festivals, Rosh Chodesh, Musaf Amidah for Rosh Chodesh` leaves, preceded by the half Kaddish from `Kaddish, Half Kaddish`, only on Rosh Chodesh), **Kaddish Shalem**, Alenu, **Mourner's Kaddish**, **Song of the Day** (only the current weekday's psalm: segment rules with `weekdays`; segment 1 is an intro note, each day starts with a `<small>ב…בשבת:</small>` heading), **Barchi Nafshi** (Rosh Chodesh only), **LeDavid** (Psalm 27: 1 Elul to Hoshana Rabba), then Post Service: Six Remembrances, Thirteen Principles.
- Edot Shacharit (`src/content/siddur/edot.ts`), following `Siddur Edot HaMizrach` order: Preparatory Prayers, Modeh Ani → Morning Blessings → Torah Blessings → Weekday Shacharit: Petichat Eliyahu, **Order of Talit**, **Order of Tefillin**, Hanna's Prayer, Morning Prayer, Incense Offering, Hodu, Pesukei D'Zimra, The Shema, Amida, Hallel (RC), Vidui, Torah Reading, Ashrei, Uva LeSion, Beit Yaakov, Song of the Day (weekday filter by the `מזמור ליום …` headings), Kaveh, Alenu. On Rosh Chodesh, use the `Rosh Hodesh` node's Uva LeSion / Song of the Day / Mussaf / Barchi Nafshi / Kaveh / Incense Offering / Alenu in place of the ordinary ones (in that node's order). Mark sections with no English as `hebrewOnly`.
- New `SiddurFlags` fields computed in `src/lib/siddurFlags.ts` with unit tests: `roshChodesh: boolean`, `cholHamoed: boolean`, `ledavid: boolean` (1 Elul – 21 Tishrei inclusive). Add matching `Condition` keys in `src/lib/siddur.ts` and treat them as "special" in `specialToday` where appropriate (not `ledavid`… decide and note).
- New `SiddurSectionId`s added to the union; titles en/he for every new section (Hebrew titles as printed in siddurim).
- Every new ref is fetched live once (the HANDOFF says Sefaria is reachable from the local machine) to confirm it returns text in the pinned versions; list any that fall back or 404 as `- NOTE:`.
- Tests: update/add tests in `src/lib/__tests__/` for the new order (first and last section ids of each nusach's Shacharit, Tefillin present in both, Song of the Day shows only today's psalm for a Monday and a Thursday, RC Musaf appears only on Rosh Chodesh). Existing tests keep passing (update expectations that encoded the old wrong order).
- `scripts/check.sh` passes.

## Files likely touched
- src/content/siddur/ashkenaz.ts, src/content/siddur/edot.ts, src/lib/siddur.ts, src/lib/siddurFlags.ts, src/lib/siddurReader.ts (specialToday), src/lib/__tests__/*, src/content/siddur/kavanahNotes.json (only if ids move)

## Out of scope
- Mincha, Maariv and other services (task 060/061). Bowing notes (057). UI changes.

- NOTE: Ashkenaz: Sefaria index puts Vidui before Avinu Malkenu; kept the task's order (Avinu Malkeinu then Vidui). Post Service 'Ten Commandments' not added (task omits it; Metsudah has no text, only 'Tanach with Nikkud').

- NOTE: Pinned-version check (live 2026-09-29): all new Ashkenaz Weekday refs return Metsudah he+en. Fallbacks: 'Kaddish, Half Kaddish' and all 9 'Musaf Amidah for Rosh Chodesh' leaves exist only in Daat Hebrew (no English) -> DAAT_HE + hebrewOnly. Edot: Hanna's Prayer, Morning Prayer, Beit Yaakov, Song of the Day and every Rosh Hodesh leaf have no English -> hebrewOnly. No 404s.

- NOTE: Edot Incense Offering (from seg 19) and Kaveh (from seg 13) have English out of line with the Hebrew; marked hebrewOnly. A per-segment English cutoff would recover the aligned part.

- NOTE: specialToday: roshChodesh/cholHamoed count as special; ledavid added to ROUTINE_KEYS (seven-week seasonal custom, would dilute the marker). Edot Beit Yaakov stays on Rosh Chodesh (not in the Rosh Hodesh node). Edot Song of the Day special psalms: fasts via aneinu, Chanukah, Purim/Taanit Esther; day-after-Yom-Kippur and house-of-mourning psalms stay visible (no flag). Edot RC-variant ids (aleinuRoshChodesh etc.) don't carry the 'aleinu' kavanah links.

- NOTE: cholHamoed flag is added and tested but not yet used by any Condition in Shacharit.

- NOTE: Review fix: new SiddurFlags.fastDay ('gedaliah'|'tevet'|'esther'|'tammuz'|'av'|null) and Condition.fastDay pick each Edot fast-day psalm. Psalm 85 (day after Yom Kippur) and Psalm 49 (house of mourning) are now always hidden (no flag); an 11 Tishrei flag could bring back Psalm 85.
