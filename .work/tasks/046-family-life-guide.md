# Family life guide: the Jewish home, marriage and children
Status: done
Blocked by: 035

## Goal
A **Family** section in the Guide tab (fourth switch option: Shabbat, Kashrut, Holidays, Family) about building a Jewish home together, for a couple growing closer to Judaism. Warm, beginner-friendly, never preachy or guilt-inducing; it meets people where they are and does not assume their relationship status, level of practice or plans (`docs/PRODUCT.md` tone). Bilingual, tradition-aware, sourced, "ask a rabbi" where practice varies.

## Acceptance criteria
- `src/content/familyGuide.json`, same schema as `shabbatGuide.json` (`{ id, titleEn, titleHe, items: { en, he, source?, tradition? }[] }`), plus the same fact-of-the-day mechanism if the other sections have it (family facts join the daily rotation only if that is a small change; otherwise leave the rotation as is and note it).
- Topics (beginner level, overview not rulings): building a Jewish home and shalom bayit (peace in the home); the mezuzah (what, where, who checks it); tzedakah in the home; hospitality (hachnasat orchim); Shabbat and holidays with a family (including with children); Friday-night blessing of children (Ashkenazi and Sephardi wording where it differs); Jewish marriage in outline (kiddushin, ketubah, chuppah, the seven blessings) for couples who may want it; the laws of family purity (taharat hamishpacha) and the mikveh as a **respectful overview only** (what it is, why it matters to many, that it is learned with a rabbi or a kallah/chatan teacher; **no detailed rulings and no calculators**); raising children Jewishly (Hebrew names, brit milah / naming a daughter, pidyon haben, bar and bat mitzvah, Jewish education, talking to children about Judaism); keeping a kosher home together when one partner is newer to it (link to Kashrut); interfaith and conversion: a short, neutral, kind note that these questions exist and that a rabbi (Orthodox, Conservative or Reform, per their path) is the right person to ask, without pressuring.
- Every non-obvious statement has a `source` (Shulchan Aruch, Talmud, Rambam, Mishnah Berurah refs); items that could not be checked are listed as `- NOTE: verify` at the bottom of this file. **No invented halacha or quotes.**
- UI: Guide gets a fourth segment **Family**; topic list and detail via the existing topic screen (`app/topic/[section]/[id].tsx` with a `family` section).
- Sensitive-topic handling: the family purity topic opens with a short, kind framing sentence (private, personal, learned with a teacher). Nothing in this task stores or tracks any personal data.
- Tests: content schema (en+he present, ids unique), tradition filtering, render test for the segment and one topic.
- `scripts/check.sh` passes.

## Files likely touched
- src/content/familyGuide.json, src/lib/guide.ts, src/components/{GuideScreen,FamilyGuide}.tsx, app/(tabs)/guide.tsx, app/topic/[section]/[id].tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Any tracker or calculator (048); the home checklist (047); pregnancy/parenting medical advice.

- NOTE: no daily fact for Family: the Home fact rotation (Shabbat/Kashrut) is unchanged; adding family facts would need a new content file and a change to the alternation in src/lib/daily.ts. GuideScreen now takes an optional fact.

- NOTE: verify: every source in src/content/familyGuide.json was written from memory (no network); check refs on Sefaria, especially: Vayikra Rabbah 9:9 (Name erased for shalom bayit), Shabbat 23b (ner beito before Chanukah), Berachot 55a and Chagigah 27a (table as altar), Rambam Ishut 15:19, Yevamot 62b

- NOTE: verify: mezuzah refs: Yoma 11b (right side), SA YD 285-291 numbering (286 rooms, 286:22 thirty days rented in diaspora, 288 writing/klaf, 289 placement and blessing likboa mezuzah, 291:1 check twice in seven years); the claim that printed/photocopied scrolls are invalid

- NOTE: verify: tzedakah refs: Rambam Matanot Aniyim 10:1, 10:4 (scowl loses merit), 10:7 (highest level); SA YD 249:1 (tenth, not over a fifth); Bava Batra 10a and SA OC 92:10 (give before prayer); 'coin before Shabbat candles' is a custom with no source given

- NOTE: verify: hospitality refs: Shabbat 127a, Avot 1:5, Rambam Avel 14:1-2 (listed hospitality among acts of kindness; check the paragraph and the 'no fixed limit' wording)

- NOTE: verify: Shabbat candles item: Rambam Shabbat 5:3 and SA OC 263:2-3 (woman lights; man lights if alone); Sukkah 42a for chinuch; Mishnah Pesachim 10:4; Exodus 13:8

- NOTE: verify: blessing of children: Genesis 48:20 and Numbers 6:24-26 wording/nikud; the Friday night custom itself has no primary source cited; the Sephardi item is deliberately generic (wording and added verses vary) - a real Sephardi text (e.g. Ha-Malach ha-goel, Gen 48:16) needs a source before being added; Eshet Chayil (Prov 31:10-31) custom

- NOTE: verify: marriage refs: Mishnah Kiddushin 1:1; SA EH 27 (formula), EH 66 (ketubah), EH 55 (chuppah/nisuin - check the number and the 'canopy symbolises the home' framing), EH 62 (sheva brachot), Ketubot 5:6 (mishnah listing food/clothing/onah), Ketubot 7b-8a, Psalm 19:6, Berachot 30b and Rema EH 65:3 (glass); ring wording 'k'dat Moshe v'Yisrael'

- NOTE: verify: family purity overview: SA YD 183-200 range, Leviticus 15:19-24 and 18:19, Niddah 31b (R. Meir: dear as at the chuppah); mikveh refs Mishnah Mikvaot 1, SA YD 201, Yevamot 47a; yoetzet halacha (Nishmat) and kallah/chatan teacher description has no citation; have a rabbi read this topic before release

- NOTE: verify: raising children: Kiddushin 29a and Rambam Talmud Torah 1:1 (father's duties), Sukkah 42a, Deut 6:7, Genesis 17:12, Leviticus 12:3, SA YD 260 and 262 (delay for health), Numbers 18:15-16 and SA YD 305 (pidyon haben, 31st day, five coins), Avot 5:21 and Niddah 45b (13 / 12); naming customs (boy at brit, girl at Torah reading/ceremony, naming after living/deceased by tradition) have no source

- NOTE: verify: kosher home: Exodus 23:19 and SA YD 87-89 (meat and milk numbering); interfaith: Kiddushin 68b, SA EH 4:19 (matrilineal), Reform 1983 patrilineal descent statement (CCAR), Yevamot 47a-b, Rambam Issurei Biah 13, SA YD 268 (conversion), Exodus 22:20, Leviticus 19:33-34; wording about what each movement does is deliberately general
