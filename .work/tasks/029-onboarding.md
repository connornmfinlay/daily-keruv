# First-run onboarding
Status: done
Blocked by: 004, 010

## Goal
A short, warm first-run flow that sets up what the app needs and explains the Shabbat rule, so nobody loses a streak by surprise (docs/PRODUCT.md → Shabbat & Yom Tov rule: "The app should say this clearly during onboarding").

## Acceptance criteria
- `app/onboarding.tsx` (shown once, before the tabs, until completed; persisted flag in the settings store `onboarded: boolean`; existing users with a location set count as onboarded):
  1. Welcome (logo if available, "Daily Keruv — drawing near, one day at a time"), language choice (en/he).
  2. Tradition: Ashkenazi / Sephardi with one-line explanations.
  3. Location: use device location (expo-location, foreground permission; reverse-geocode name if available, else "My location") or enter manually (reuse the settings location form); time zone from the device; "in Israel" toggle defaulting from coordinates (inside Israel's rough bounding box) — user can change it.
  4. The Shabbat & Yom Tov rule: clear, kind explanation — opening the app from candle lighting to havdalah resets the joint streak; a "Shabbatot kept" counter grows for each one kept; no notifications then. Checkbox "I understand" required to continue.
  5. Reminders: quick toggles for Shacharit/Mincha/Maariv/daily learning (defaults from the notification prefs if task 012 has landed; otherwise skip this step gracefully).
  6. Partner (optional): "Invite your partner later from Settings" placeholder.
- Pure helper `isInIsraelApprox(lat, lon)` unit-tested.
- Satisfying finish (gold burst reused from the Kavanah celebration if available) → Home.
- All strings en+he; RTL-safe.
- Tests: flow blocks on the Shabbat-rule checkbox, stores tradition/location, marks onboarded, and is skipped for already-onboarded users.
- `scripts/check.sh` passes.

## Files likely touched
- app/onboarding.tsx, app/_layout.tsx, src/components/onboarding/*, src/state/settings.ts, src/lib/geo.ts (+ test), src/i18n/{en,he}.json, src/__tests__/onboarding.test.tsx

## Out of scope
- Actual partner pairing (task 031).
