# Jewish home setup checklist
Status: done
Blocked by: 046

## Goal
A calm tick-off list for setting up a Jewish home over time, in the style of the Shabbat preparation checklist: not a task list to be shamed by, just a helpful map of what many families gather. Ticks stay on-device.

## Acceptance criteria
- `src/content/homeChecklist.json` bilingual groups: **Doorposts** (mezuzot for the rooms that need one; have them checked), **Shabbat items** (candlesticks, matches or candles, kiddush cup, challah board and cover, havdalah set: candle, spices, cup), **Kitchen** (separate meat and dairy dishes, sponges and towels, a kosher-marked pot list, Pesach set later; link to the Kashrut topics), **Holidays** (menorah, sukkah materials, lulav and etrog as needed, seder plate; link to the Holidays guide), **Tzedakah** (a tzedakah box), **Books** (siddur, chumash, a family bencher). Each item optional, with a one-line "why" and a `tradition` filter where it matters.
- UI: a "Home checklist" card at the top of Guide → Family, opening a screen with the groups; ticks in `src/state/homeChecklist.ts` (on-device only, never synced), a gentle progress count, **no XP**, no red or nagging.
- Bilingual, RTL, dark mode. Tests for content schema, store, and render.
- `scripts/check.sh` passes.

## Files likely touched
- src/content/homeChecklist.json, src/state/homeChecklist.ts, src/components/HomeChecklistCard.tsx, app/(tabs)/guide.tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Shopping links or prices.

- NOTE: verify: mezuzah check frequency left to a rabbi (no number given); havdalah spices 'cloves common' and multi-wick candle; tzedakah before candle lighting custom; sukkah shared/community, lulav/etrog bought new yearly; Hebrew wording of all 'why' lines needs a Hebrew-reader review
