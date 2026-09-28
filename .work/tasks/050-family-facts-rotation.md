# Family facts in the Home daily-fact rotation
Status: done
Blocked by: 046

## Goal
The Home fact card alternates Shabbat and Kashrut facts day by day. Add Family facts to the rotation (Shabbat, Kashrut, Family in turn) so the app surfaces the Family guide too.

## Acceptance criteria
- `src/content/familyFacts.json` in the same schema as `shabbatFacts.json` / `kashrutFacts.json` (bilingual, `source`, optional `tradition`): about 30 short, warm, beginner-friendly facts drawn from the Family guide themes (mezuzah, hospitality, tzedakah at home, shalom bayit, Shabbat with children, Jewish names, blessing children, keeping a kosher home together, Jewish holidays at home). **No family-purity/niddah/mikveh facts, and nothing on marriage law, conversion or interfaith**: keep facts light and safe for a daily card. No invented halacha; every fact has a `source`; anything unverifiable is added with `scripts/task.sh note 050 "verify: ..."`.
- `src/lib/daily.ts`: the day-by-day alternation cycles through three sections; deterministic and covered by tests (the same day always gives the same fact, sections rotate, tradition filtering).
- Guide → Family shows its own fact of the day at the top, like the other Guide tabs (`GuideScreen` accepts an optional `fact` already).
- Update `docs/PRODUCT.md` (the home sketch says Shabbat and Kashrut alternate) to say the three take turns.
- `scripts/check.sh` passes.

## Files likely touched
- src/content/familyFacts.json, src/lib/daily.ts, src/components/FamilyGuide.tsx, app/(tabs)/index.tsx (only if the fact selection lives there), src/lib/__tests__/daily.test.ts, docs/PRODUCT.md

## Out of scope
- New guide topics.

- NOTE: verify: family fact 'blessing-sephardi' cites Genesis 48:20; Numbers 6:24-26 only as the shared verses; the claim that Sephardi wording differs by community came unsourced from familyGuide.json

- NOTE: verify: 'shabbat-two-loaves' (Shabbat 117b; Ex 16:22), 'shabbat-kiddush-wine' (Pesachim 106a), 'chanukah-household' (Shabbat 21b), 'sukkah-dwelling', 'pursue-peace' (Avot 1:12), 'names-avraham-sarah' were newly written with Hebrew by the dev; please have the Hebrew and citations spot-checked. Other facts reuse text and sources already in familyGuide.json
