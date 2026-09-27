# Jerusalem compass screen
Status: todo
Blocked by: 004, 013

## Goal
A satisfying compass that points to Jerusalem using the device's true heading.

## Acceptance criteria
- Dep: expo-location (and expo-haptics) via Expo-compatible versions.
- `app/compass.tsx` reachable from a Home button: asks location permission if needed (falls back to the saved settings location); uses `Location.watchHeadingAsync` `trueHeading` (fallback `magHeading` with a notice); shows a themed SVG compass dial with a Temple/Jerusalem marker at the bearing from `bearingToJerusalem`, the distance in km, and the current mode.
- When `isFacing` becomes true: golden glow on the dial + one light haptic (not repeated until you leave and re-enter the zone).
- Low accuracy (`accuracy` ≤ 1 on Android / large on iOS) → calibration hint (figure-eight).
- Settings: compass mode great-circle (default) vs rhumb/"mizrach" with a short explanation and "ask your rabbi" note. en+he strings.
- Pure `useFacingState` logic (enter/exit with hysteresis) unit-tested; screen render test with heading mocked.
- `scripts/check.sh` passes.

## Files likely touched
- app/compass.tsx, src/components/CompassDial.tsx, src/lib/facing.ts (+ test), src/state/settings.ts (compassMode), app/settings.tsx, app/(tabs)/index.tsx, src/i18n/{en,he}.json, package.json, app.json

## Out of scope
- Siddur integration (later task).
