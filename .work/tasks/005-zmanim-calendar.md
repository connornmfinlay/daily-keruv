# Zmanim, Hebrew date and parsha (pure lib)
Status: todo

## Goal
On-device calculation of daily prayer times, Hebrew date and the weekly parsha using `@hebcal/core` (docs/PRODUCT.md features 4 and 5, offline decision).

## Acceptance criteria
- Dep: @hebcal/core.
- `src/lib/calendar.ts` (no React) exporting:
  - `type Loc = { latitude; longitude; timeZone; elevation?; israel: boolean; name? }`
  - `getZmanim(date: Date, loc: Loc): Record<ZmanKey, Date | null>` with keys: alotHaShachar, misheyakir, sunrise (netz), sofZmanShmaGRA, sofZmanShmaMGA, sofZmanTfillaGRA, chatzot, minchaGedola, minchaKetana, plagHaMincha, sunset (shkiah), tzeit (8.5°).
  - `getHebrewDate(date: Date, lang: 'en'|'he'): string` (e.g. "5 Tishrei 5787" / Hebrew with gematriya).
  - `getParsha(date: Date, israel: boolean, lang): { name: string; nameHe: string } | null` — the parsha read on the upcoming Shabbat (null if a holiday reading replaces it).
  - `getNextPrayer(now: Date, loc): { prayer: 'shacharit'|'mincha'|'maariv'; startsAt: Date; endsAt: Date | null }` — Shacharit window netz→sofZmanTfillaGRA, Mincha minchaGedola→sunset, Maariv tzeit→(next alot). Returns the current prayer if within its window, else the next one.
- Unit tests with fixed dates and a fixed location (Jerusalem 31.778, 35.235, Asia/Jerusalem, elev 754): sunrise/sunset within ±2 min of hebcal's own values, sanity ordering (alot < netz < chatzot < shkiah < tzeit), known parsha for a known Shabbat (verify with hebcal in the test, e.g. assert name is a non-empty string and matches a hard-coded known date/parsha pair you verify by running hebcal), getNextPrayer boundaries.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/calendar.ts, src/lib/__tests__/calendar.test.ts, package.json

## Out of scope
- UI (task 009), Shabbat/Yom Tov window (task 006), tradition-specific zmanim variants.
