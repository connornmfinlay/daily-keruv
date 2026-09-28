# Counting the Omer
Status: done
Blocked by: 005, 011, 012

## Goal
Help with the nightly mitzvah of Sefirat HaOmer from the second night of Pesach to Shavuot (49 nights), including the weekly and daily count, the blessing and text, and a nightly reminder. It appears only during the Omer, so Home stays simple.

## Acceptance criteria
- `src/lib/omer.ts` (pure, tested, hebcal-based): which night to count tonight (the count starts at tzeit / nightfall for the user's location, and the day number increments then), "X days, which is N weeks and M days" in Hebrew and English, and start/end dates.
- Screen `app/omer.tsx`: tonight's count in large Hebrew text with the blessing and the count sentence (Ashkenaz/Sephardi nusach differences where there are any, e.g. the Sephardi/Edot text of Ledavid/Ana Bekoach if included; keep to core: blessing, count, HaRachaman), an English translation, and a "I counted" tick with a 49-dot progress row. A gentle, sourced explanation of what to do if a night is missed (the halacha differs on whether to keep blessing; state it from a cited source, note the tradition difference, and say "ask a rabbi").
- A home card only while the Omer is running and only after tzeit; tapping opens the screen.
- Nightly reminder kind in the planner (`src/lib/notifications.ts`) at tzeit plus an offset the user can set; **not on Shabbat or Yom Tov nights** (the Omer counting on those nights happens with a printed siddur; the app says so, e.g. "tonight is Shabbat: count from your printed siddur").
- Omer semi-mourning customs (no weddings, haircuts) as an info card with tradition-aware dates (Lag BaOmer, Ashkenazi vs. Sephardi periods), sourced, with "ask a rabbi".
- XP: small, once per night counted; a badge for 49 in a row. Never shaming.
- Bilingual, RTL, dark mode. Tests for the pure lib (edge: counting before/after tzeit, Israel vs. diaspora Pesach), plus a render test.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/omer.ts, src/content/omer.json, app/omer.tsx, app/(tabs)/index.tsx, src/state/omer.ts, src/lib/notifications.ts, src/lib/progress.ts (action + badge), src/i18n/{en,he}.json, tests

## Out of scope
- A full Maariv service for the Omer nights (the siddur already exists).

- NOTE: verify: Omer content in src/content/omer.json. (1) Hebrew nikud of blessing/HaRachaman and the count number words (src/lib/omer.ts) against a printed siddur / Sefaria. (2) 'בָּעֹמֶר' (Ashkenaz) vs 'לָעֹמֶר' (Sephardi/Edot) wording, and whether HaRachaman text differs by nusach. (3) Missed-night rulings, SA OC 489:8: missed whole day -> continue without blessing (Mechaber), other view keeps blessing; confirm and attribute per tradition. (4) Semi-mourning periods for Ashkenaz (until Lag BaOmer / 3 Sivan; from after Pesach or RC Iyar, Rema OC 493:2 / MB) and Sephardi (until Lag BaOmer) are worded generally; confirm exact ranges. (5) Ledavid/Ana Bekoach/Psalm 67 left out (out of scope).
