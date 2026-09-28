# Jewish calendar: fasts, holidays and important dates
Status: done
Blocked by: 005, 035

## Goal
A calendar screen (month view plus an agenda list) showing the Hebrew and civil dates together with fast days, holidays, Shabbat, Rosh Chodesh, the parsha and other important dates, computed locally with hebcal for the user's location and tradition (Israel vs. diaspora Yom Tov days).

## Acceptance criteria
- `src/lib/jewishCalendar.ts` (pure, tested, no React): `monthGrid(year, month, opts)` returns weeks of days; each day has the civil date, Hebrew date (en/he), and a list of typed events: `shabbat` (with parsha), `yomtov`, `cholhamoed`, `fast` (major: Yom Kippur, Tisha B'Av; minor: Tzom Gedalia, 10 Tevet, Ta'anit Esther, 17 Tammuz), `chanukah`, `purim`, `roshchodesh`, `omer` (day count), `minor` (Tu BiShvat, Lag BaOmer, Yom HaShoah/HaZikaron/HaAtzmaut/Yerushalayim) and `personal` (only if task 039 exists; otherwise leave the hook). Each event carries the `holidays.json` id (task 035) when one exists, for linking.
- Fast days show start and end times for the saved location (alot hashachar to tzeit, sunset to tzeit for Yom Kippur/Tisha B'Av, candle lighting and havdalah on Shabbat and Yom Tov) via the existing zmanim code. Note Tisha B'Av / 17 Tammuz deferral when the date falls on Shabbat (nidche), handled by hebcal.
- Israel vs. diaspora setting respected (second days of Yom Tov, Simchat Torah, Shmini Atzeret); Ashkenazi/Sephardi differences only where they matter (e.g. Omer mourning periods are not decided here: omit).
- `app/calendar.tsx`: month navigation (previous/next, "today"), a day cell with a small coloured dot per event type (fast dots distinct, colour-blind friendly: use shape or letter as well as colour), tap a day to see its events, times and a link to the holiday detail screen. Agenda mode: the next 60 days as a list. Toggle between Hebrew-month and civil-month views. Hebrew months and RTL layout correct (week starts Sunday; grid mirrors in RTL).
- Reached from a calendar icon in the Home header and from the top of Guide → Holidays. No new tab (five tabs stay).
- Works offline, no network. Bilingual, dark mode, Jerusalem theme.
- Does not show Hebrew date rollover incorrectly at sunset: after sunset the "today" marker moves to the next Hebrew day (see the known follow-up in `.work/HANDOFF.md`); test it.
- Tests: fixtures for a known year (e.g. Sukkot and Yom Kippur 5787, 5786 leap-year Adar I/II), fast days falling on Shabbat, Israel vs. diaspora; render test for the month grid and day sheet.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/jewishCalendar.ts, app/calendar.tsx, src/components/calendar/{MonthGrid,DaySheet}.tsx, app/(tabs)/index.tsx, src/components/HolidaysGuide.tsx, src/i18n/{en,he}.json, tests

## Out of scope
- Exporting to the device calendar or ICS (possible later, opt-in); sync of personal dates with the partner.

- NOTE: Leap-year fixture uses 5787 (5786 is not leap). Personal dates: CalendarOpts.personal hook only, wire when 039 lands. No location: dates shown (diaspora), times hidden. Home header Hebrew date still civil-day based.
