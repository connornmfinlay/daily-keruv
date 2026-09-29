# Siddur: after-blessings, Havdalah, Kiddush Levana, Chanukah lights, blessings on sights
Status: done
Blocked by: 060

## Goal
User request (2026-09-29): "make sure the siddur has everything in it". The brief lists "common brachot"; add the missing everyday services from the same sources.

## Acceptance criteria
- New `ServiceId`s (with en/he names in i18n and in `ServiceList`), both nusachim:
  - `boreiNefashot` (Ashkenaz `Berachot, Birkat Hanehenin, Eating, Brachot Achronot, Borei Nefashot`; Edot: find it inside `Blessings on Enjoyments` or `Al Hamihya` and use segment refs). Consider grouping with Me'ein Shalosh under an "After eating" heading in the list.
  - `brachotSights` (Ashkenaz `Berachot, Birkat Hanehenin, Blessings on Sights Sounds and Smells`; Edot `Assorted Blessings and Prayers, Rainbow` + `Blessings on Lighting and Thunder`).
  - `havdalah` (Ashkenaz `Shabbat, Havdalah`; Edot `Havdalah, Havdala`). Weekday use only: note in the list that it is for after Shabbat ends.
  - `birkatHalevana` (Ashkenaz `Weekday, Maariv, Birkat HaLevana`; Edot `Blessing of the Moon`).
  - `chanukahLights` (Ashkenaz `Festivals, Chanukah, Service for Lighting Chanukah Candles` leaves; Edot `Hanukkah, Menorah Lighting`), shown in the list only during Chanukah (and the day before).
- Each new ref fetched live once; version titles pinned; `hebrewOnly` where there is no free English.
- `flagsService` maps the new services sensibly; `allRefs` includes them so they download with the nusach.
- Tests for the service list (Chanukah lights only in season) and that `allRequests` includes the new refs.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/siddur.ts, src/content/siddur/ashkenaz.ts, src/content/siddur/edot.ts, src/lib/siddurReader.ts, src/components/siddur/ServiceList.tsx, src/i18n/en.json, src/i18n/he.json, tests

## Out of scope
- Shabbat and Yom Tov services (the app is not opened then).
