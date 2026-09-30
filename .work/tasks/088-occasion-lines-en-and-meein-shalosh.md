# Siddur: occasion lines in the English-only layout and in Ashkenaz Me'ein Shalosh
Status: done

## Goal
Follow-ups from task 080 (Ya'aleh V'Yavo occasion lines, src/lib/siddurVariants.ts):
1. The `en` (English only) layout doesn't split Ya'aleh V'Yavo into occasion lines ("On Rosh Chodesh: …",
   "On Pesach: …"), so the English reader can't see which line is today's.
2. Ashkenaz Me'ein Shalosh (Al HaMichyah) has occasion lines too (Shabbat, Rosh Chodesh, festivals) but they
   aren't split (it isn't in `VARIANT_SECTIONS`; find its section id in src/content/siddur/ashkenaz.ts).

## Acceptance criteria
- In the `en` layout, Ya'aleh V'Yavo shows one line per occasion with the same labels, today's highlighted and
  others dimmed, as the Hebrew layouts do (Amidah and Birkat HaMazon, both nusachs where English exists; where
  there is no English, keep today's behaviour).
- Ashkenaz Me'ein Shalosh: the occasion lines are split and labelled the same way (today's highlighted).
  Check the real Sefaria HTML first (`node --experimental-strip-types scripts/dump-siddur-text.mjs <scratchDir>
  ashkenaz --json=<file>`) and add a real-HTML fixture like `yaaleh.json`. Edot unchanged unless it has the
  same markup.
- Action marks (src/lib/siddurActions.ts skips rows with `variants`) still land where they did.
- Tests for both. `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/lib/siddurVariants.ts, src/lib/siddurReader.ts, src/components/siddur/SiddurRowView.tsx, fixtures/tests

## Out of scope
- New occasions or wording changes.
