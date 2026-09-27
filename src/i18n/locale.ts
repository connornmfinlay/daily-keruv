import { getLocales } from 'expo-localization';

export type Language = 'en' | 'he';

export function languageFromLocale(languageCode: string | null | undefined): Language {
  return languageCode?.toLowerCase().startsWith('he') ? 'he' : 'en';
}

export function deviceLanguage(): Language {
  try {
    return languageFromLocale(getLocales()[0]?.languageCode);
  } catch {
    return 'en';
  }
}
