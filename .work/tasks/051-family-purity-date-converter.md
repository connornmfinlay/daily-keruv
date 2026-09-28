# Family purity helper: Hebrew-to-civil date converter screen
Status: done
Blocked by: 049

## Goal
Spec §2.1 of `.work/research/family-purity.md` allows converting between Hebrew and civil dates from the user's own inputs. `src/lib/familyPurity.ts` has the converter but no screen. Add a small screen inside the gated helper.

## Acceptance criteria
- A "Date converter" item in the helper menu (`app/family-purity/`), reachable only behind the existing gate (Settings switch and optional lock; deep links cannot skip it).
- Two-way conversion of a single date the user picks: civil to Hebrew and Hebrew to civil, using the existing pure functions; shows nothing else. No storage of the converted dates, no reminders, no rulings; follow the spec's language rules and the forbidden-word test (`src/i18n/familyPurity.*.json`, key prefix `fp`).
- Twilight/after-nightfall handling exactly as the spec describes: the app never resolves it for the user.
- en/he strings in `src/i18n/familyPurity.{en,he}.json`; tests for the screen (gated when off) and any new pure helper.
- `scripts/check.sh` passes.

## Files likely touched
- app/family-purity/converter.tsx, app/family-purity/_layout.tsx, app/family-purity/index.tsx, src/i18n/familyPurity.{en,he}.json, tests

## Out of scope
- Anything that computes a status, count or reminder.
