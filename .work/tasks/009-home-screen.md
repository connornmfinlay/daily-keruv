# Home screen: today at a glance
Status: done

## Goal
The home screen sketch from docs/PRODUCT.md: greeting + Hebrew date, next prayer with time, mitzvah of the day, daily Shabbat fact and Kashrut fact cards, streak + Shabbatot kept, parsha of the week card — all offline.

## Acceptance criteria
- `app/(tabs)/index.tsx` composes cards from `src/components/` (e.g. `Card`, `ZmanimCard`, `MitzvahCard`, `FactCard`, `StreakCard`, `ParshaCard`), themed via `useTheme()`, all strings via i18n (en+he), content language follows settings.
- Uses `src/lib/calendar.ts` for Hebrew date, next prayer (and a compact list: netz, sof zman shma, shkiah, tzeit) and parsha; `src/lib/daily.ts` for mitzvah/facts filtered by tradition; streak numbers from a new persisted `src/state/streak.ts` store wrapping `src/lib/streak.ts` (initial state only; no events wired except a "Mark today done ✓" button that dispatches `dayCompleted` for `by: 'me'`, with a satisfying check animation using `Animated` or reanimated if already installed).
- If no location is set, the zmanim card shows a prompt linking to Settings.
- Times formatted in the location's time zone (`Intl.DateTimeFormat` with `timeZone`).
- Render test: Home renders mitzvah title, both fact cards and the streak card with a mocked settings store (location set) and a fixed clock.
- `scripts/check.sh` passes.

## Files likely touched
- app/(tabs)/index.tsx, src/components/*.tsx, src/state/streak.ts, src/i18n/{en,he}.json
- app/__tests__/ or src/components/__tests__/home.test.tsx

## Out of scope
- Shabbat-rule detection on app open, notifications, parsha explanations, partner sync.

- NOTE: Streak store dispatch defaults to empty restDays; once Shabbat/Yom Tov detection lands (task 010?), pass real rest days so Shabbat is not counted as a missed day.
