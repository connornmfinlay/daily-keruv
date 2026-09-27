# Hebrew/English i18n with RTL
Status: done

## Goal
Full bilingual UI support (docs/PRODUCT.md feature 10). English and Hebrew string files, a language hook, RTL for Hebrew.

## Acceptance criteria
- Deps: i18next, react-i18next, expo-localization.
- `src/i18n/en.json` and `src/i18n/he.json` with identical key sets; all existing visible UI strings (tab titles, screen titles) moved into them. Hebrew translations are real Hebrew (e.g. בית, לימוד, כוונה, שבת, כשרות).
- `src/i18n/index.ts` initialises i18next; default language from device locale (`he*` → he, else en); `setLanguage(lang)` exported.
- `isRTL(lang)` pure helper; when language changes, `I18nManager.allowRTL(true)` and `forceRTL(isRTL)` are called (note in a comment that a reload is needed for layout flip on native).
- Unit test: en and he key sets are identical (recursive key comparison), and `isRTL`.
- Screens/tabs use `t()` for all strings.
- `scripts/check.sh` passes.

## Files likely touched
- src/i18n/{index.ts,en.json,he.json}, src/i18n/__tests__/*
- app/_layout.tsx, app/(tabs)/*.tsx
- package.json (deps), jest setup if i18n needs mocking

## Out of scope
- Settings screen UI to switch language (task 004), content translation.
