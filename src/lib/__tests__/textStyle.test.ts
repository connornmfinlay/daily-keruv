import {
  clampFontScale,
  englishFamily,
  FRANK_RUHL_BOLD_FAMILY,
  basicInstructions,
  layoutFor,
  resolveTextStyle,
  type TextStylePrefs,
} from '../textStyle';
import { darkTheme, lightTheme } from '../../theme/tokens';

const prefs: TextStylePrefs = {
  hebrewFont: 'frankRuhl',
  englishFont: 'serif',
  fontScale: 1,
  lineSpacing: 'normal',
  layouts: { siddur: 'koren', tanakh: 'koren', books: 'koren' },
  nikud: true,
  kabbalisticName: false,
  instructions: 'full',
  kavanahNotes: true,
  actionMarkers: true,
};

describe('basicInstructions', () => {
  it('applies basic mode to every Hebrew-led layout, never to English only', () => {
    for (const l of ['he', 'heEnInstructions', 'koren', 'interlinear', 'sideBySide'] as const) {
      expect(basicInstructions('basic', l)).toBe(true);
      expect(basicInstructions('full', l)).toBe(false);
    }
    expect(basicInstructions('basic', 'en')).toBe(false);
  });
});

describe('clampFontScale', () => {
  it('clamps to 0.8–1.8 and rounds to 0.1 steps', () => {
    expect(clampFontScale(0.5)).toBe(0.8);
    expect(clampFontScale(2.4)).toBe(1.8);
    expect(clampFontScale(1.24)).toBe(1.2);
    expect(clampFontScale(1.1 + 0.1)).toBe(1.2);
    expect(clampFontScale(Number.NaN)).toBe(1);
  });
});

describe('englishFamily', () => {
  it('uses a platform serif, or the system sans', () => {
    expect(englishFamily('serif', 'ios')).toBe('Georgia');
    expect(englishFamily('serif', 'android')).toBe('serif');
    expect(englishFamily('sans', 'ios')).toBeUndefined();
  });
});

describe('resolveTextStyle', () => {
  it('uses the bundled font with its bold face for headings by default', () => {
    const s = resolveTextStyle(prefs, lightTheme, { platform: 'ios' });
    expect(s.he).toMatchObject({
      fontFamily: 'FrankRuhlLibre_400Regular',
      fontSize: 22,
      lineHeight: 35,
      writingDirection: 'rtl',
      color: lightTheme.colors.text,
    });
    expect(s.en).toMatchObject({ fontFamily: 'Georgia', fontSize: 17, writingDirection: 'ltr' });
    expect(s.heading.fontFamily).toBe(FRANK_RUHL_BOLD_FAMILY);
    expect(s.heading.color).toBe(lightTheme.colors.primary);
  });

  it('scales sizes and sets line height by spacing', () => {
    const s = resolveTextStyle({ ...prefs, fontScale: 1.5, lineSpacing: 'compact' }, lightTheme);
    expect(s.he.fontSize).toBe(33);
    expect(s.he.lineHeight).toBe(Math.round(33 * 1.3));
    expect(s.en.fontSize).toBe(Math.round(17 * 1.5));
    const airy = resolveTextStyle({ ...prefs, lineSpacing: 'airy' }, lightTheme);
    expect(airy.en.lineHeight).toBe(Math.round(17 * 1.9));
  });

  it('clamps an out-of-range scale', () => {
    const s = resolveTextStyle({ ...prefs, fontScale: 3 }, lightTheme);
    expect(s.he.fontSize).toBe(Math.round(22 * 1.8));
  });

  it('uses a downloaded font when ready, with a synthetic bold heading', () => {
    const s = resolveTextStyle({ ...prefs, hebrewFont: 'davidLibre' }, lightTheme);
    expect(s.he.fontFamily).toBe('DavidLibre_400Regular');
    expect(s.heading).toMatchObject({ fontFamily: 'DavidLibre_400Regular', fontWeight: '700' });
  });

  it('falls back to Frank Ruhl when the chosen font is not ready', () => {
    const s = resolveTextStyle({ ...prefs, hebrewFont: 'notoSansHebrew' }, lightTheme, {
      hebrewFontReady: false,
    });
    expect(s.he.fontFamily).toBe('FrankRuhlLibre_400Regular');
    expect(s.heading.fontFamily).toBe(FRANK_RUHL_BOLD_FAMILY);
  });

  it('styles instructions muted and responses highlighted, per theme', () => {
    const s = resolveTextStyle({ ...prefs, englishFont: 'sans' }, darkTheme);
    expect(s.en.fontFamily).toBeUndefined();
    expect(s.instruction).toMatchObject({
      fontSize: 13,
      color: darkTheme.colors.textMuted,
      fontStyle: 'italic',
    });
    expect(s.response).toMatchObject({
      fontFamily: 'FrankRuhlLibre_400Regular',
      backgroundColor: darkTheme.colors.surfaceAlt,
      color: darkTheme.colors.text,
    });
  });
});

describe('layoutFor', () => {
  const layouts = { siddur: 'heEnInstructions', tanakh: 'sideBySide', books: 'heEnInstructions' } as const;
  it('gives each reader its own layout', () => {
    expect(layoutFor({ layouts }, 'siddur')).toBe('heEnInstructions');
    expect(layoutFor({ layouts }, 'tanakh')).toBe('sideBySide');
  });
  it('offers Hebrew with English instructions only in the siddur', () => {
    expect(layoutFor({ layouts }, 'books')).toBe('he');
  });
});
