# Family life guide: the Jewish home, marriage and children
Status: todo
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
