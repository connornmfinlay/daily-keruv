# Shabbat and Kashrut section screens
Status: todo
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
