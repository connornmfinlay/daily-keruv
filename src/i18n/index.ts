import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';

import { useSettings } from '../state/settings';
import en from './en.json';
import he from './he.json';
import fpEn from './familyPurity.en.json';
import fpHe from './familyPurity.he.json';
import { languageFromLocale, type Language } from './locale';

export { languageFromLocale, type Language };

export const resources = {
  // The family purity helper's strings live in their own files, under the `fp` key.
  en: { translation: { ...en, fp: fpEn } },
  he: { translation: { ...he, fp: fpHe } },
} as const;

const i18n = createInstance();

export function isRTL(lang: string): boolean {
  return lang === 'he';
}

// Native layout direction only flips after an app reload; I18nManager changes are
// persisted and take effect on next launch (or via Updates.reloadAsync()).
function applyDirection(lang: Language) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(isRTL(lang));
}

/** Persist the language in settings and switch i18next to it. */
export async function setLanguage(lang: Language): Promise<void> {
  useSettings.getState().setLanguage(lang);
  if (i18n.language !== lang) await i18n.changeLanguage(lang);
}

i18n.on('languageChanged', (lng) => applyDirection(languageFromLocale(lng)));

// The persisted settings store owns the language (defaulting to the device locale).
i18n.use(initReactI18next).init({
  resources,
  lng: useSettings.getState().language,
  fallbackLng: 'en',
  initAsync: false,
  interpolation: { escapeValue: false },
});

// Follow the store, including when it rehydrates from AsyncStorage after launch.
useSettings.subscribe((state, prev) => {
  if (state.language !== prev.language && state.language !== i18n.language) {
    void i18n.changeLanguage(state.language);
  }
});

export default i18n;
