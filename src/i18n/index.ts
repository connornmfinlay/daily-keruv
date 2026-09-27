import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';

import en from './en.json';
import he from './he.json';

export type Language = 'en' | 'he';

export const resources = {
  en: { translation: en },
  he: { translation: he },
} as const;

const i18n = createInstance();

export function isRTL(lang: string): boolean {
  return lang === 'he';
}

export function languageFromLocale(languageCode: string | null | undefined): Language {
  return languageCode?.toLowerCase().startsWith('he') ? 'he' : 'en';
}

function deviceLanguage(): Language {
  try {
    return languageFromLocale(getLocales()[0]?.languageCode);
  } catch {
    return 'en';
  }
}

// Native layout direction only flips after an app reload; I18nManager changes are
// persisted and take effect on next launch (or via Updates.reloadAsync()).
function applyDirection(lang: Language) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(isRTL(lang));
}

export async function setLanguage(lang: Language): Promise<void> {
  await i18n.changeLanguage(lang);
}

i18n.on('languageChanged', (lng) => applyDirection(languageFromLocale(lng)));

const initialLanguage = deviceLanguage();

i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: 'en',
  initAsync: false,
  interpolation: { escapeValue: false },
});

export default i18n;
