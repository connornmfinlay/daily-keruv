# Persisted settings store + Settings screen
Status: done

## Goal
One persisted settings store for user preferences, and a Settings screen to change them.

## Acceptance criteria
- Deps: zustand, @react-native-async-storage/async-storage.
- `src/state/settings.ts`: zustand store persisted to AsyncStorage with: `language: 'en'|'he'`, `themePref: 'system'|'light'|'dark'`, `tradition: 'ashkenazi'|'sephardi'`, `location: { name: string; latitude: number; longitude: number; timeZone: string; elevation?: number; israel: boolean } | null`, `candleLightingMinutes: number` (default 18), `havdalahMinutes: number` (default 50 = tzeit Rabbeinu Tam style fixed minutes; allow 0 meaning "use tzeit hakochavim 8.5°"). Setters for each.
- ThemeProvider and i18n read their initial value from the store (theme pref and language are now persisted).
- Settings route `app/settings.tsx` (reachable via a gear button in the Home header) with controls for language, theme, tradition, and location entry (manual: name, lat, lon, IANA time zone, "in Israel" toggle). Device GPS is out of scope. All strings via i18n in en+he.
- Unit tests for the store's defaults and setters (mock AsyncStorage with its official jest mock).
- `scripts/check.sh` passes.

## Files likely touched
- src/state/settings.ts, src/state/__tests__/settings.test.ts
- app/settings.tsx, app/(tabs)/_layout.tsx or app/(tabs)/index.tsx (gear button), app/_layout.tsx
- src/theme/ThemeProvider.tsx, src/i18n/index.ts, src/i18n/{en,he}.json
- jest setup file, package.json

## Out of scope
- GPS location lookup, city search, notifications settings.

- NOTE: check.sh fails only because tsc/eslint/jest scan .claude/worktrees/* (other agents' checkouts). Suggest excluding .claude/ in tsconfig exclude, eslint ignores, jest testPathIgnorePatterns+modulePathIgnorePatterns. Also: an npm ci run in a worktree without package.json walks up and wipes the main repo's node_modules.

- NOTE: Settings hydrate async from AsyncStorage; first frame uses defaults (possible theme/lang flash). Consider gating splash on useSettings.persist.hasHydrated().
- NOTE (orchestrator): added .claude/ excludes to tsconfig, eslint and jest config so agent worktrees are not scanned.
