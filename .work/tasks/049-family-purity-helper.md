# Family purity helper (private, opt-in via "married" setting)
Status: done
Blocked by: 048, 046

## User decisions (2026-09-28, on the 048 open questions)
Follow all the recommendations in `.work/research/family-purity.md` §14: **no** "N days after date X" reminders; **no** "done" ticks for hefsek/bedikot days; **drop** the advanced `countHefsekDay` option; **no** free-text notes; partner sharing is a separate later opt-in task. Store data in SecureStore (not AsyncStorage). A rabbi/yoetzet review was proposed as a release gate; **the user decided to skip it (2026-09-28).**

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

- NOTE: verify: (release gate waived by the user, 2026-09-28) A rabbi or yoetzet halacha must review all en/he wording (src/i18n/familyPurity.{en,he}.json), the defaults (5 min days, count of 7, tzeit 8.5 degrees) and the twilight/nightfall handling before release. Add to the HANDOFF double-check batch. The UI states no halachic source citations at all, so the spec's Shulchan Aruch / Rema / Niddah citations (spec section 4, all from memory) are unused and still unverified.

- NOTE: verify: SecureStore with WHEN_UNLOCKED_THIS_DEVICE_ONLY is excluded from iCloud backup / device migration on iOS, and Android Keystore-encrypted values cannot be restored from Auto Backup. Confirm in the SDK 57 docs and on a device.

- NOTE: verify: expo-screen-capture usePreventScreenCapture (FLAG_SECURE on Android; partial on iOS) and the JS PrivacyCover on inactive/background: check the app switcher on real iOS and Android devices. Also expo-local-authentication (Face ID plugin string in app.json, passcode fallback via getEnrolledLevelAsync) needs a device run in a dev build, not Expo Go.

- NOTE: verify: Android notification channel 'private' with lockscreenVisibility SECRET and neutral title/body; iOS may still show the body on the lock screen (the Reminders screen tells the user to use phone notification settings). Check on devices.

- NOTE: NOTE: Hebrew-to-civil conversion exists as fromHebrew() in src/lib/familyPurity.ts (tested) but has no UI yet; the entry screen shows each date's Hebrew date (civil to Hebrew only).

- NOTE: NOTE: Settings shows 'Delete family purity data' only while the switch is on (nothing reads the store while off); after 'Just hide' the saved dates can be deleted by switching on again. Strings live in src/i18n/familyPurity.{en,he}.json merged under the fp key in src/i18n/index.ts (avoids clashing with en/he.json edits); own parity and forbidden-word test.

- NOTE: NOTE: dropped per user decisions: countHefsekDay, done ticks, free-text notes, N-days-after reminders, partner sharing. Planner change: Reminder.onDates and kind 'private' in src/lib/notifications.ts; scheduler takes privateReminders and schedules them on channel 'private' with one neutral text.
