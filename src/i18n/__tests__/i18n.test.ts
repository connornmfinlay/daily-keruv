import { I18nManager } from 'react-native';

import en from '../en.json';
import he from '../he.json';
import i18n, { isRTL, languageFromLocale, setLanguage } from '../index';

function keyPaths(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj)
    .flatMap(([key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      return value !== null && typeof value === 'object'
        ? keyPaths(value as Record<string, unknown>, path)
        : [path];
    })
    .sort();
}

describe('translations', () => {
  it('en and he have identical key sets', () => {
    expect(keyPaths(he)).toEqual(keyPaths(en));
  });

  it('he strings are non-empty', () => {
    const flat = (o: Record<string, unknown>): unknown[] =>
      Object.values(o).flatMap((v) =>
        v !== null && typeof v === 'object' ? flat(v as Record<string, unknown>) : [v],
      );
    for (const v of flat(he)) expect(typeof v === 'string' && v.length > 0).toBe(true);
  });
});

describe('isRTL', () => {
  it('is true for Hebrew and false for English', () => {
    expect(isRTL('he')).toBe(true);
    expect(isRTL('en')).toBe(false);
  });
});

describe('languageFromLocale', () => {
  it('maps he* to he and everything else to en', () => {
    expect(languageFromLocale('he')).toBe('he');
    expect(languageFromLocale('he-IL')).toBe('he');
    expect(languageFromLocale('en')).toBe('en');
    expect(languageFromLocale('fr')).toBe('en');
    expect(languageFromLocale(null)).toBe('en');
  });
});

describe('setLanguage', () => {
  afterEach(async () => {
    await setLanguage('en');
    jest.restoreAllMocks();
  });

  it('switches strings and forces RTL for Hebrew', async () => {
    const allow = jest.spyOn(I18nManager, 'allowRTL');
    const force = jest.spyOn(I18nManager, 'forceRTL');
    await setLanguage('he');
    expect(i18n.t('tabs.home')).toBe('בית');
    expect(allow).toHaveBeenCalledWith(true);
    expect(force).toHaveBeenLastCalledWith(true);
    await setLanguage('en');
    expect(i18n.t('tabs.home')).toBe('Home');
    expect(force).toHaveBeenLastCalledWith(false);
  });
});
