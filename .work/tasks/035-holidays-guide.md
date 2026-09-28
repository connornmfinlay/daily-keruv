# Holidays guide: what to buy, do and avoid
Status: done
Blocked by: 005, 021

## Goal
A **Holidays** section in the Guide tab (a third switch option next to Shabbat and Kashrut) with practical, beginner-friendly info for every holiday and fast day: what it is, **what to buy or prepare beforehand**, **what to do**, and **what is forbidden or customary to avoid**. Example content the user asked for: Sukkot needs a lulav and etrog (and a sukkah) bought in advance; on Yom Kippur we do not wear leather shoes (with the other four afflictions). Tone per `docs/PRODUCT.md`: warm, never preachy or guilt-inducing.

## Acceptance criteria
- `src/content/holidays.json`: one entry per holiday `{ id, titleEn, titleHe, blurbEn/He, prep: { en, he, leadDays?, source?, tradition? }[], observe: { en, he, source?, tradition? }[], avoid: { en, he, source?, tradition? }[], customs: {...}[], siddur?: { en, he }[] }`. Dates are NOT stored; they come from `@hebcal/core` (`src/lib/calendar.ts`).
- Holidays covered (minimum): Rosh Hashana, Tzom Gedalia, Yom Kippur, Sukkot (incl. Hoshana Rabba, Shemini Atzeret, Simchat Torah), Chanukah, 10 Tevet, Tu BiShvat, Ta'anit Esther, Purim, Pesach (incl. chametz search/burning/sale, seder plate, matzah, kitniyot), Lag BaOmer, Shavuot, 17 Tammuz, Tisha B'Av, Rosh Chodesh.
- The user's examples are present and correct:
  - Sukkot: prep = build/arrange a sukkah, buy a lulav set (lulav, etrog, hadas, aravah) with a lead time of a few weeks, checking an etrog with a rabbi; Ashkenazi/Sephardi differences where they exist (e.g. minhagim of the etrog).
  - Yom Kippur: the five afflictions (eating and drinking, washing, anointing, leather shoes, marital relations); a note on who is exempt (children, pregnant or ill people: ask a rabbi); prep = pre-fast meal (seuda mafseket), candles, a non-leather-shoes reminder.
  - Also: Rosh Hashana (shofar, apples and honey, Tashlich), Chanukah (menorah, candles or oil, lighting times), Purim (megillah, mishloach manot, matanot la'evyonim, seudah), Pesach (chametz), Shavuot (dairy custom, night learning), Tisha B'Av (five afflictions, Eicha, low chairs).
- Tradition-aware items use the existing `tradition` filter (e.g. kitniyot, Ashkenazi/Sephardi customs); where practice varies, say so and suggest asking a rabbi (`docs/PRODUCT.md` accuracy principle). **No invented halacha or quotes**: every non-obvious item has a `source` (Shulchan Aruch / Mishnah Berurah / Talmud ref); anything that could not be checked is listed as `- NOTE: verify` at the bottom of this file.
- UI: `app/(tabs)/guide.tsx` gains a third segment **Holidays**. The tab shows the next upcoming holiday (with "in N days" and its Hebrew date from hebcal) at the top, then the list of holidays in calendar order starting from today, each opening a detail screen (reuse `app/topic/[section]/[id].tsx` with a new `holidays` section, or a sibling route).
- Detail screen sections: "Before the holiday: what to get", "What we do", "What we avoid", "Customs", "In the siddur" (short pointer only, no duplicate siddur text).
- Bilingual with RTL, dark mode, no XP for reading.
- Tests: content schema (en and he present, ids unique, every hebcal holiday key mapped), calendar-order list, render test for the Guide switch and a detail screen.
- `scripts/check.sh` passes.

## Files likely touched
- src/content/holidays.json, src/lib/holidays.ts (pure: holiday id from hebcal event, upcoming list), src/lib/guide.ts, src/components/{GuideScreen,HolidaysGuide}.tsx, app/(tabs)/guide.tsx, app/topic/[section]/[id].tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Home card and prep checklist (036); reminders (037); Omer counting (038); full holiday services in the siddur (the app is not used on Yom Tov).

- NOTE: verify (Sefaria/print): seif-level sources in holidays.json were written from memory, not checked: Rema OC 583:1-2 (apples, nuts, Tashlich), 582:9, 610:2, 613:2-3, 616-618, 621:6, 624:5, 671:2, 690:17, 694:1, 696, 550:1 (minor-fast exemptions), 554:5-6 and 555:1 (Tisha B'Av). Also Magen Avraham 494:1, Zohar Emor 103b, Pri Etz Hadar, Yerushalmi Berachot 2:4, the Chief Rabbinate Kaddish day (10 Tevet), whether Yizkor is said by Sephardim on Yom Kippur.
- NOTE: Etrog/lulav minhagim and Three Weeks/Nine Days customs are only "communities differ, ask a rabbi".
- NOTE: Hebrew text is agent-drafted; needs a Hebrew-speaker proofread.
- NOTE: orchestrator fixed two lines that wrongly said you "cannot cook from scratch" on Yom Tov (cooking for that day is allowed from an existing flame).
