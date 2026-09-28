# Family purity helper (private, opt-in via "married" setting)
Status: todo
Blocked by: 048, 046

## User decisions (2026-09-28, on the 048 open questions)
Follow all the recommendations in `.work/research/family-purity.md` §14: **no** "N days after date X" reminders; **no** "done" ticks for hefsek/bedikot days; **drop** the advanced `countHefsekDay` option; **no** free-text notes; partner sharing is a separate later opt-in task. Store data in SecureStore (not AsyncStorage). A rabbi/yoetzet review of wording, sources and defaults is a **release gate** (list it in the handoff double-check batch).

## Goal
Implement the helper specified in `.work/research/family-purity.md` (task 048). Read that file first; it is the source of truth for scope, wording and privacy rules. Off by default; the user turns it on in Settings once married.

## Acceptance criteria
- **Setting** in `src/state/settings.ts` and `app/settings.tsx`: "We are married: turn on family purity features", default `false`, with a confirmation dialog on enabling. While `false`, nothing of the helper is reachable or scheduled: no route entry point, no card, no reminders (routes may exist but redirect back). Turning it off hides it and cancels its notifications; data is kept until the user deletes it.
- Pure logic in `src/lib/familyPurity.ts` (no React, tested): only computes dates from user-entered inputs and configurable customs (per the spec); never returns a halachic status; no rulings. Tests with fixed dates, including nightfall boundaries, Shabbat/Yom Tov, and leap years.
- Screen(s) per the spec, reached from Guide → Family (only when enabled). Warm, discreet wording; a visible "ask your rabbi" line on each screen; a short "how to use this responsibly" screen the first time.
- Privacy: data stored on-device only (`src/state/familyPurity.ts`); optional biometric/passcode lock (use `expo-local-authentication`, installed with the SDK-57 matching version); never included in Supabase sync or the partner engine (test that the sync payload builder cannot read this store); one-tap delete-all in the feature and via Settings; neutral notification text.
- Reminders (optional, user-configured) go through the existing planner with the no-notification rule for Shabbat/Yom Tov (`src/lib/notifications.ts`), with neutral wording.
- Bilingual (en/he), RTL, dark mode. Never any XP, streaks or badges for this feature.
- Tests: the setting gating (hidden when off), lock flow, privacy (not in sync), the pure logic, and render tests.
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/familyPurity.ts, src/state/{settings,familyPurity}.ts, app/settings.tsx, app/family-purity/*.tsx, app/(tabs)/guide.tsx or src/components/FamilyGuide.tsx, src/lib/notifications.ts, src/i18n/{en,he}.json, package.json, tests

## Out of scope
- Any halachic ruling; sharing with the partner; medical features.
