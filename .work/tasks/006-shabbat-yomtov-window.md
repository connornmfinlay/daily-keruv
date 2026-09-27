# Shabbat & Yom Tov "no-open" window (pure lib)
Status: done

## Goal
Know, for a location, exactly when Shabbat or Yom Tov is in effect (candle lighting → havdalah), so the app can apply the Shabbat rule and silence notifications (docs/PRODUCT.md → "Shabbat & Yom Tov counter and rule").

## Acceptance criteria
- `src/lib/shabbat.ts` (no React), using `@hebcal/core` and `Loc` from `src/lib/calendar.ts`:
  - `type RestWindow = { start: Date; end: Date; kind: 'shabbat'|'yomtov'|'both'; id: string }` where `id` is stable per window (e.g. ISO date of the start's civil date + kind) so it can be used as a counter key.
  - `getRestWindows(from: Date, to: Date, loc, opts: { candleLightingMinutes: number; havdalahMinutes: number }): RestWindow[]` — merges contiguous days (e.g. Yom Tov followed by Shabbat, 2-day diaspora Yom Tov, Rosh Hashana) into ONE window. Yom Tov = days where melacha is forbidden (Pesach 1&7(+2&8 diaspora), Shavuot (1 or 2), Rosh Hashana 1&2, Yom Kippur, Sukkot 1(+2), Shmini Atzeret/Simchat Torah). Uses `loc.israel` for diaspora vs Israel. Chol HaMoed and minor holidays are NOT rest windows.
  - `isInRestWindow(now: Date, loc, opts): RestWindow | null`.
  - `nextRestWindow(now, loc, opts): RestWindow`.
- Unit tests: a normal Friday→Saturday window (start ≈ sunset−18m, end ≈ tzeit/havdalah); Rosh Hashana 5787 in Jerusalem merged 2-day window; diaspora (e.g. New York, America/New_York, israel:false) Pesach first days = 2-day window vs Israel = 1 day; Yom Tov adjoining Shabbat merged; a Wednesday midday returns null.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/shabbat.ts, src/lib/__tests__/shabbat.test.ts

## Out of scope
- Streak logic (task 007), notifications, UI.
