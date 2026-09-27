# Bundled bilingual content + daily picks
Status: todo

## Goal
Small bundled content for offline use (docs/PRODUCT.md features 1, 2, 9, 11): mitzvot list, Shabbat facts, Kashrut facts, with a deterministic "of the day" selection.

## Acceptance criteria
- `src/content/mitzvot.json`: at least 30 entries `{ id, titleEn, titleHe, summaryEn, summaryHe, source /* e.g. "Devarim 6:7" or "Sefer HaChinuch #420" */, category: 'daily'|'shabbat'|'kashrut'|'between-people'|'prayer'|'holidays', traditionNote?: { ashkenazi?: {en,he}, sephardi?: {en,he} } }`. Well-known, uncontroversial mitzvot with accurate sources (e.g. Shema, tefillin, mezuzah, birkat hamazon, honouring parents, tzedakah, lashon hara, Shabbat candles, kiddush, separating meat and milk, shechita, loving one's fellow, returning lost objects). Beginner-friendly, warm tone.
- `src/content/shabbatFacts.json` and `src/content/kashrutFacts.json`: at least 20 each `{ id, en, he, source? }`. Include Ashkenazi/Sephardi differences only where well-established, with `tradition?: 'ashkenazi'|'sephardi'` (e.g. waiting between meat and dairy: common Ashkenazi 6 hours with other customs of 3 or 1; Sephardi 6 hours; kitniyot on Pesach). Where practice varies, the text says so and suggests asking a rabbi. Accuracy over invention — no fabricated quotes.
- `src/lib/daily.ts` (no React): `pickOfTheDay<T extends {id: string}>(items: T[], day: 'YYYY-MM-DD', salt: string): T` deterministic, different salt → independent sequence; `filterByTradition(items, tradition)` keeps items with no tradition tag or matching tag. Content loaders `getMitzvahOfDay(day, tradition)`, `getShabbatFact(day, tradition)`, `getKashrutFact(day, tradition)`.
- Unit tests: determinism, changes across days, tradition filtering, JSON schema validation (every entry has non-empty en and he, unique ids).
- `scripts/check.sh` passes.

## Files likely touched
- src/content/{mitzvot,shabbatFacts,kashrutFacts}.json
- src/lib/daily.ts, src/lib/__tests__/daily.test.ts, src/lib/__tests__/content.test.ts

## Out of scope
- UI, book texts, kavanah lessons, parsha content.
