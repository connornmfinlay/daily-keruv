# Cartoon Third Temple logo + app icon
Status: todo

## Goal
The brand mark from docs/PRODUCT.md → Theme & branding: a friendly, cartoonised Third Temple, warm and welcoming, on the Jerusalem sunny-hills palette.

## Acceptance criteria
- `src/components/Logo.tsx`: react-native-svg component, props `size`, `variant: 'full'|'mark'`. Design: rounded, chunky cartoon Temple (Jerusalem-stone cream walls, golden roof/trim, blue accents #0038B8, a soft sun behind, gentle hills), friendly proportions, no text in the mark, no people/faces, no religious symbols beyond the building itself. Looks good at 24px and 256px.
- Same artwork as a standalone `assets/logo.svg`, and a script `scripts/make-icons.mjs` (uses `sharp` as a devDependency, or @resvg/resvg-js) to render `assets/icon.png` (1024), `assets/adaptive-icon.png` / android foreground+background, `assets/splash-icon.png`, `assets/favicon.png`. Run it and commit the PNGs; `app.json` points at them, splash background = light theme background.
- Home header shows the Logo mark next to the app name.
- Render test for Logo (both variants).
- `scripts/check.sh` passes.

## Files likely touched
- src/components/Logo.tsx, assets/logo.svg, assets/*.png, scripts/make-icons.mjs, app.json, app/(tabs)/index.tsx or its header, package.json

## Out of scope
- Other illustrations.

- NOTE: Hebrew app name set to 'קירוב יומי' (app.name); confirm with user. Splash has light background only; a dark splash (backgroundColor #0B1633 via expo-splash-screen 'dark' option) could follow. Android monochrome icon is a line drawing (overlapping outlines visible through unfilled shapes).
