# Shabbat and Kashrut section screens
Status: done
Blocked by: 004, 008

## Goal
Dedicated Shabbat and Kashrut sections (docs/PRODUCT.md feature 9) with browsable rules and facts, adapting to tradition.

## Acceptance criteria
- `src/content/shabbatGuide.json` and `src/content/kashrutGuide.json`: topics `{ id, titleEn, titleHe, items: { en, he, source?, tradition? }[] }`. Shabbat: preparing for Shabbat, candle lighting, kiddush, the 39 melachot (overview by category, not exhaustive rulings), muktzeh basics, havdalah, "asking a rabbi". Kashrut: kosher animals/fish/birds, shechita and kosher supervision symbols (general), meat & dairy separation and waiting times (tradition-aware), kitchen basics, checking produce for insects, Pesach and kitniyot (tradition-aware), eating out. Accurate, beginner-level, sources where possible, variance noted.
- `app/(tabs)/shabbat.tsx` and `app/(tabs)/kashrut.tsx`: fact of the day at top, then topic list → topic detail screen. Shabbat tab also shows this week's candle lighting & havdalah for the saved location and the "Shabbatot kept" counter.
- Content tests (schema, en+he present); render tests for both tabs.
- `scripts/check.sh` passes.

## Files likely touched
- src/content/{shabbatGuide,kashrutGuide}.json, app/(tabs)/{shabbat,kashrut}.tsx, app/topic/[section]/[id].tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Quizzes, XP for reading topics.

- NOTE: verify (Sefaria unreachable): shabbatGuide sources OC 263:2-3 (who lights), 271:13 (revi'it), 272:9 (kiddush on bread), 299:10 (hamavdil before melacha), 279 (candlestick muktzeh); Sephardi bless-then-light has no source (Yalkut Yosef?)

- NOTE: verify: kashrutGuide sources Rema/SA YD 39 (glatt vs chalak; exact se'if), YD 87:3 + 116:2 (poultry/fish), YD 88:2 (heker), Aruch HaShulchan YD 84:36 (naked-eye insects), SA OC 462:1 vs Rema 462:4 (egg matzah), Bechorot 5b-7b

- NOTE: idea: useNow() is duplicated in app/(tabs)/index.tsx and shabbat.tsx; could move to a shared hook
