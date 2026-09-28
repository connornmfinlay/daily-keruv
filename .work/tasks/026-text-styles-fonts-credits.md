# Text-style settings, fonts on demand, and About/credits
Status: todo
Blocked by: 004

## Goal
The siddur/book text styles from docs/PRODUCT.md → Siddur → "Text styles", plus the licence credits the sources require (Metsudah CC-BY, Wikisource CC-BY-SA, fonts OFL).

## Acceptance criteria
- `src/state/textStyle.ts` persisted store: `hebrewFont: 'frankRuhl'|'davidLibre'|'notoSerifHebrew'|'notoSansHebrew'` (default frankRuhl), `englishFont: 'serif'|'sans'`, `fontScale` (0.8–1.8, step 0.1), `lineSpacing` ('compact'|'normal'|'airy'), `layout: 'he'|'en'|'sideBySide'|'interlinear'|'koren'` (default 'koren'), `nikud: boolean` (true), `kabbalisticName: boolean` (false). Setters.
- Fonts: bundle **only** Frank Ruhl Libre (Hebrew, OFL, e.g. `@expo-google-fonts/frank-ruhl-libre` regular+bold) via expo-font. The other three Hebrew fonts download on demand from a pinned CDN URL (e.g. jsDelivr of the matching `@expo-google-fonts/*` package's `.ttf`), are saved with expo-file-system, loaded with `Font.loadAsync` from the local file, and kept (pinned) once chosen. `src/services/fonts.ts` with `ensureFont(id) → Promise<'ready'|'failed'>`, falling back to Frank Ruhl on failure. No downloads during a rest window.
- Pure helper `src/lib/textStyle.ts`: `resolveTextStyle(prefs, theme) → { he: TextStyle; en: TextStyle; instruction; heading; response }` (font family, size = base × scale, lineHeight by spacing). Unit-tested.
- Settings → "Text & reading" screen: all options with a live preview of a short bilingual sample (a Modeh Ani line in Hebrew + English, both public domain), shown with the chosen options. en+he strings.
- Settings → "About & credits" screen: app name/version; data sources and licences: Sefaria (texts), Metsudah Siddur 1981 (CC-BY, required attribution text), Siddur Edot HaMizrach Shaliehsaboo Edition (CC0) and Sefaria Community Translation (CC0), Hebrew Wikisource (CC-BY-SA 4.0), Hebcal (@hebcal/core, GPL-2.0 — state the licence), fonts (OFL). en+he.
- Tests: store defaults/setters, resolveTextStyle, fonts service with mocks (cached, download, failure fallback, rest guard), render test of both screens.
- `scripts/check.sh` passes.

## Files likely touched
- src/state/textStyle.ts, src/lib/textStyle.ts, src/services/fonts.ts, app/text-style.tsx, app/about.tsx, app/settings.tsx (links), app/_layout.tsx (load bundled font), src/i18n/{en,he}.json, package.json, tests

## Out of scope
- Siddur reader (task 027).

- NOTE: Metsudah credit says 'CC BY' without a version number; confirm the exact CC BY version on Sefaria's version page and add a licence link if wanted. Added src/state/restGuard.ts (isRestNow from settings) for the font download guard; textStore callers can reuse it. Extracted Segmented/Section into src/components/SettingsControls.tsx for reuse by the new screens.
