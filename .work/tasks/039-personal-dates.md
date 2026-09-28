# Personal dates: yahrzeits, Hebrew birthdays, keruv anniversary
Status: done
Blocked by: 005, 011, 012

## Goal
Let each person save dates that matter and be reminded on the right **Hebrew** date each year: yahrzeits (with a Kaddish/candle reminder), Hebrew birthdays, and the anniversary of starting their keruv journey. Privacy: stored **on-device only**, never synced with the partner unless the user opts in (`docs/PRODUCT.md` privacy).

## Acceptance criteria
- `src/lib/personalDates.ts` (pure, tested, hebcal): convert a civil or Hebrew date to the next occurrence(s) in a given year, including the known edge cases (Adar I/II, 30 Cheshvan and 30 Kislev in short years, leap-year births in Adar), with the rule used stated in code comments and cited.
- Screen `app/dates.tsx` (from Settings): add/edit/delete entries with name, kind (yahrzeit, birthday, anniversary) and date; shows the next date for each. Yahrzeit info card: lighting a candle, learning in their memory, tzedakah, Kaddish where relevant; short, sourced, tradition-aware where customs differ; "ask a rabbi".
- Reminder kinds in the planner: the evening before a yahrzeit (a yahrzeit starts at nightfall the evening before) and on the morning of a birthday; not on Shabbat or Yom Tov (move to before candle lighting).
- Home shows a small line (not a card) on the day: "Yahrzeit of X tonight". Names are shown only on the local device; notification text avoids the full name when the phone is locked if the OS allows it (or uses a generic text; user setting).
- Bilingual, RTL. Tests for the pure conversion and reminder timing; render test for the screen.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/personalDates.ts, src/state/personalDates.ts, app/dates.tsx, app/settings.tsx, app/(tabs)/index.tsx, src/lib/notifications.ts, src/i18n/{en,he}.json, tests

## Out of scope
- Sharing dates with the partner (possible later, opt-in).

- NOTE: verify: yahrzeit for a death in ordinary-year Adar remembered in a leap year uses Adar II (Rema YD 402:12); Sephardi practice / Mechaber not checked

- NOTE: verify: 30 Cheshvan/30 Kislev yahrzeit in a short year uses the 29th (Calendrical Calculations p.113); Rema YD 402:12 wording on 'day before Rosh Chodesh' vs 1 Kislev not checked

- NOTE: verify: info card citations (Prov 20:27 candle, SA YD 376 kaddish, Yizkor days, Sephardi hashkavah) and 30-min-before-sunset candle timing need a rabbi's review

- NOTE: NOTE: Home date line has no render test; personal reminders are wired in src/services/scheduler.ts + useReminderScheduler.ts
