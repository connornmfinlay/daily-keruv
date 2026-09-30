/**
 * Reading text styles for the siddur and book reader: typeface, size, line spacing and layout.
 * Pure TypeScript: turns the user's preferences and the theme into concrete text styles.
 */
import type { Theme } from '../theme/tokens';

export type HebrewFontId = 'frankRuhl' | 'davidLibre' | 'notoSerifHebrew' | 'notoSansHebrew';
export type EnglishFont = 'serif' | 'sans';
export type LineSpacing = 'compact' | 'normal' | 'airy';
export type TextLayout = 'he' | 'heEnInstructions' | 'en' | 'sideBySide' | 'interlinear' | 'koren';
/** Siddur instructions: the source's full commentary, or only the basic bowing and standing cues. */
export type InstructionsMode = 'full' | 'basic';

/** Which reader: the siddur, Tanakh (chapters, the parsha text, the daily Tanakh), or the other Learn books. */
export type ReaderContext = 'siddur' | 'tanakh' | 'books';
export const READER_CONTEXTS: readonly ReaderContext[] = ['siddur', 'tanakh', 'books'];

export type TextStylePrefs = {
  hebrewFont: HebrewFontId;
  englishFont: EnglishFont;
  /** Multiplier on the base sizes, 0.8–1.8 in steps of 0.1. */
  fontScale: number;
  lineSpacing: LineSpacing;
  /** Each reader remembers its own layout. */
  layouts: Record<ReaderContext, TextLayout>;
  nikud: boolean;
  kabbalisticName: boolean;
  /** Siddur only, Hebrew-led layouts: `basic` hides the source's commentary. */
  instructions: InstructionsMode;
  /** Siddur only: the app's inline kavanah notes and lesson links. */
  kavanahNotes: boolean;
  /** Siddur only: triangles at the words where you bow, stand or rise. */
  actionMarkers: boolean;
};

/** Layouts in the order they are offered. */
export const LAYOUT_CHOICES: readonly TextLayout[] = [
  'koren',
  'he',
  'heEnInstructions',
  'en',
  'sideBySide',
  'interlinear',
];

/** The layout for a reader; `heEnInstructions` is siddur-only and reads as `he` elsewhere. */
export function layoutFor(prefs: Pick<TextStylePrefs, 'layouts'>, context: ReaderContext): TextLayout {
  const layout = prefs.layouts[context];
  return layout === 'heEnInstructions' && context !== 'siddur' ? 'he' : layout;
}

/** True when basic instructions apply: the siddur in a Hebrew-led layout (not `en`). */
export function basicInstructions(mode: InstructionsMode, layout: TextLayout): boolean {
  return mode === 'basic' && layout !== 'en';
}

export const HEBREW_FONTS: readonly HebrewFontId[] = [
  'frankRuhl',
  'davidLibre',
  'notoSerifHebrew',
  'notoSansHebrew',
];

/** The only Hebrew font bundled in the install; the others download on demand. */
export const BUNDLED_HEBREW_FONT: HebrewFontId = 'frankRuhl';

/** Font family names as registered with expo-font. */
export const HEBREW_FONT_FAMILIES: Record<HebrewFontId, string> = {
  frankRuhl: 'FrankRuhlLibre_400Regular',
  davidLibre: 'DavidLibre_400Regular',
  notoSerifHebrew: 'NotoSerifHebrew_400Regular',
  notoSansHebrew: 'NotoSansHebrew_400Regular',
};
export const FRANK_RUHL_BOLD_FAMILY = 'FrankRuhlLibre_700Bold';

export const FONT_SCALE_MIN = 0.8;
export const FONT_SCALE_MAX = 1.8;
export const FONT_SCALE_STEP = 0.1;

/** Clamps to [0.8, 1.8] and rounds to the nearest 0.1 step. */
export function clampFontScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1;
  const clamped = Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, scale));
  const steps = Math.round(clamped / FONT_SCALE_STEP);
  return Math.round(steps * FONT_SCALE_STEP * 10) / 10;
}

/** Line height as a multiple of the font size. */
export const LINE_HEIGHT_FACTOR: Record<LineSpacing, number> = {
  compact: 1.3,
  normal: 1.6,
  airy: 1.9,
};

/** Base font sizes (at scale 1). Hebrew with nikud reads best a little larger than English. */
export const BASE_SIZES = { he: 22, en: 17, instruction: 13, heading: 20 } as const;

/** Structural subset of React Native's TextStyle, so this module stays free of React imports. */
export type ReadingTextStyle = {
  fontFamily?: string;
  fontSize: number;
  lineHeight: number;
  color: string;
  fontWeight?: '400' | '700';
  fontStyle?: 'normal' | 'italic';
  backgroundColor?: string;
  writingDirection?: 'ltr' | 'rtl';
  textAlign?: 'left' | 'right' | 'center';
};

export type ResolvedTextStyle = {
  he: ReadingTextStyle;
  en: ReadingTextStyle;
  /** Liturgical instructions ("stand", "bow here"): small and muted. */
  instruction: ReadingTextStyle;
  heading: ReadingTextStyle;
  /** The congregation's responses: highlighted. */
  response: ReadingTextStyle;
};

export type ResolveOptions = {
  /** False when the chosen Hebrew font is not (yet) available: fall back to the bundled font. */
  hebrewFontReady?: boolean;
  /** Platform.OS; picks a system serif that exists on the device. */
  platform?: string;
};

/** System font family for English; undefined means the platform default (sans). */
export function englishFamily(font: EnglishFont, platform = 'ios'): string | undefined {
  if (font === 'sans') return undefined;
  return platform === 'ios' ? 'Georgia' : 'serif';
}

export function resolveTextStyle(
  prefs: TextStylePrefs,
  theme: Theme,
  { hebrewFontReady = true, platform }: ResolveOptions = {},
): ResolvedTextStyle {
  const hebrewFont = hebrewFontReady ? prefs.hebrewFont : BUNDLED_HEBREW_FONT;
  const heFamily = HEBREW_FONT_FAMILIES[hebrewFont];
  const scale = clampFontScale(prefs.fontScale);
  const factor = LINE_HEIGHT_FACTOR[prefs.lineSpacing];
  const sized = (base: number) => {
    const fontSize = Math.round(base * scale);
    return { fontSize, lineHeight: Math.round(fontSize * factor) };
  };
  const he: ReadingTextStyle = {
    fontFamily: heFamily,
    ...sized(BASE_SIZES.he),
    color: theme.colors.text,
    writingDirection: 'rtl',
    textAlign: 'right',
  };
  const en: ReadingTextStyle = {
    fontFamily: englishFamily(prefs.englishFont, platform),
    ...sized(BASE_SIZES.en),
    color: theme.colors.text,
    writingDirection: 'ltr',
    textAlign: 'left',
  };
  // Custom fonts need an explicit bold family; only the bundled font ships one.
  const heading: ReadingTextStyle =
    hebrewFont === 'frankRuhl'
      ? { fontFamily: FRANK_RUHL_BOLD_FAMILY, ...sized(BASE_SIZES.heading), color: theme.colors.primary }
      : { fontFamily: heFamily, fontWeight: '700', ...sized(BASE_SIZES.heading), color: theme.colors.primary };
  return {
    he,
    en,
    instruction: {
      ...sized(BASE_SIZES.instruction),
      color: theme.colors.textMuted,
      fontStyle: 'italic',
    },
    heading,
    response: { ...he, backgroundColor: theme.colors.surfaceAlt },
  };
}
