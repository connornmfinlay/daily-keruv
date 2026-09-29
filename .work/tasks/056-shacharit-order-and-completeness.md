# Shacharit: correct order, missing sections, Tefillin and Tallit
Status: todo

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
