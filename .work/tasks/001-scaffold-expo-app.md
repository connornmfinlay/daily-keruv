# Scaffold Expo app with working checks
Status: done

## Goal
Create the Expo (managed) + expo-router + TypeScript app in the repo root so that `scripts/check.sh` runs typecheck, lint and tests and prints `CHECK: PASS`. See `docs/PRODUCT.md` → Technical conventions.

## Acceptance criteria
- `package.json` at repo root, name `daily-keruv`, with the latest stable Expo SDK, expo-router, TypeScript strict (`tsconfig.json` extends `expo/tsconfig.base`, `"strict": true`, path alias `@/*` → `src/*`).
- npm scripts: `start`, `typecheck` (`tsc --noEmit`), `lint` (ESLint with `eslint-config-expo`, flat config), `test` (jest with `jest-expo` preset).
- `app.json`: name "Daily Keruv", slug `daily-keruv`, scheme `dailykeruv`, `userInterfaceStyle: "automatic"`, `supportsRTL: true` under `extra` or `ios/android` as Expo expects for RTL.
- Routes: `app/_layout.tsx` (root Stack) and a tab layout `app/(tabs)/_layout.tsx` with 5 placeholder tabs: Home (`index`), Learn, Kavanah, Shabbat, Kashrut. Each screen renders a title Text only.
- One smoke test `src/lib/__tests__/smoke.test.ts` (e.g. `1+1`) so the jest setup is proven, plus a render test of the Home screen using `@testing-library/react-native`.
- `.gitignore` covers `node_modules/`, `.expo/`, `dist/`, `web-build/`, `*.log`.
- `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- package.json, package-lock.json, app.json, tsconfig.json, eslint.config.js, jest config (in package.json), babel.config.js if needed
- app/_layout.tsx, app/(tabs)/_layout.tsx, app/(tabs)/{index,learn,kavanah,shabbat,kashrut}.tsx
- src/lib/__tests__/smoke.test.ts, .gitignore

## Out of scope
- Theming, i18n, any real content or logic. Do not add icons/art assets beyond Expo defaults.

- NOTE: Expo API (api.expo.dev) is blocked by proxy; use EXPO_OFFLINE=1 npx expo install. Pinned eslint ^9 (eslint-config-expo plugins). Added react-dom 19.2.3 to resolve peer conflict. Home render test lives in src/__tests__/ since tests under app/ would be treated as routes.
