# Port: Ya'aleh V'Yavo occasion lines
Status: done
Blocked by: 079

## Goal
Port from branch `siddur-minimal-english-instructions` (commit 632c4be; task file 060-yaaleh-variants.md there). User: "the temple service
paragraph, can you make each of the sentences that need to be said on the holidays more distinguishable".

## Acceptance criteria
- Bring over `src/lib/siddurVariants.ts` (`variantLines`), `SiddurFlags.yaalehOccasion`, `withVariants` in
  siddurReader, `VariantLinesView` in SiddurRowView, `yaalehAsPrayer` (Edot Ya'aleh V'Yavo as prayer text in
  Full mode), i18n labels, the real-HTML fixture `yaaleh.json` and tests.
- Each occasion line on its own line with a small label in the UI language; today's highlighted with the
  insert accent, others dimmed; all equal when no occasion applies. Amidah (all services, both nusachs) and
  Birkat HaMazon. Works with Full/Basic, Koren, and main's `heEnInstructions` layout.
- `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/lib/{siddurVariants,siddurFlags,siddurReader,siddurText}.ts, src/components/siddur/SiddurRowView.tsx,
  src/components/siddur/SiddurReader.tsx, src/i18n/{en,he}.json, tests
