# Jerusalem theme tokens with light/dark mode
Status: done

## Goal
A theme system giving the holy Jerusalem look (docs/PRODUCT.md → "Theme & branding"): light = sunny day over Jerusalem hills (white, Jerusalem-stone cream, golden sun, Israel blue #0038B8 accent); dark = Jerusalem at night (deep blue sky, warm lit stone, gold accents).

## Acceptance criteria
- `src/theme/tokens.ts`: `lightTheme` and `darkTheme` objects of identical shape (`colors`: background, surface, surfaceAlt, text, textMuted, primary, primaryText, accent (gold), success, danger, border; plus `spacing`, `radius`, `font` sizes). Export a `Theme` type.
- `src/theme/ThemeProvider.tsx` + `useTheme()` hook. Preference `'system' | 'light' | 'dark'` held in the provider (persisting it is task 004); `'system'` follows `useColorScheme()`.
- Pure helper `resolveScheme(pref, systemScheme)` in `src/theme/resolve.ts` with unit tests.
- Contrast: `text` on `background` and `primaryText` on `primary` meet WCAG AA (≥4.5:1) in both themes — add a unit test with a small contrast-ratio helper.
- `src/components/JerusalemBackdrop.tsx`: a lightweight decorative header using `react-native-svg` (layered hill silhouettes + sun in light mode; moon/stars in dark mode). No bitmap assets.
- Root layout wraps the app in ThemeProvider; tabs and screens use theme colours (tab bar, headers, background). Home screen shows the backdrop at the top.
- `scripts/check.sh` passes.

## Files likely touched
- src/theme/{tokens.ts,resolve.ts,ThemeProvider.tsx}, src/theme/__tests__/*
- src/components/JerusalemBackdrop.tsx
- app/_layout.tsx, app/(tabs)/_layout.tsx, app/(tabs)/index.tsx

## Out of scope
- Persisting the preference, settings UI, logo, fonts download.

- NOTE: react-native-svg pinned to 15.15.4 via npm (expo install blocked by proxy; version from expo bundledNativeModules.json). Placeholder tab screens also given theme text colour so they stay readable in dark mode.
