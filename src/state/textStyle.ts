import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  clampFontScale,
  type EnglishFont,
  type HebrewFontId,
  type InstructionsMode,
  type LineSpacing,
  type ReaderContext,
  type TextLayout,
  type TextStylePrefs,
} from '../lib/textStyle';

export type TextStyleState = TextStylePrefs & {
  setHebrewFont: (hebrewFont: HebrewFontId) => void;
  setEnglishFont: (englishFont: EnglishFont) => void;
  /** Clamped to 0.8–1.8 and rounded to 0.1 steps. */
  setFontScale: (fontScale: number) => void;
  setLineSpacing: (lineSpacing: LineSpacing) => void;
  /** Sets one reader's layout. */
  setLayout: (context: ReaderContext, layout: TextLayout) => void;
  setNikud: (nikud: boolean) => void;
  setKabbalisticName: (kabbalisticName: boolean) => void;
  setInstructions: (instructions: InstructionsMode) => void;
  setKavanahNotes: (kavanahNotes: boolean) => void;
  setActionMarkers: (actionMarkers: boolean) => void;
};

export const TEXT_STYLE_STORAGE_KEY = 'daily-keruv/text-style';

export const DEFAULT_TEXT_STYLE: TextStylePrefs = {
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

export const TEXT_STYLE_VERSION = 3;

/**
 * v0 stored one `layout` for everything: every reader starts from it.
 * v1 had no `instructions` or `kavanahNotes`: they start at their defaults.
 * v2 had no `actionMarkers`: it starts on.
 */
export function migrateTextStyle(stored: unknown, version: number): TextStylePrefs {
  const old = (stored ?? {}) as Partial<TextStylePrefs> & { layout?: TextLayout };
  const { layout, ...rest } = old;
  const l = layout ?? DEFAULT_TEXT_STYLE.layouts.siddur;
  const layouts = version >= 1 && old.layouts ? old.layouts : { siddur: l, tanakh: l, books: l };
  return { ...DEFAULT_TEXT_STYLE, ...rest, layouts };
}

export const useTextStyle = create<TextStyleState>()(
  persist(
    (set) => ({
      ...DEFAULT_TEXT_STYLE,
      setHebrewFont: (hebrewFont) => set({ hebrewFont }),
      setEnglishFont: (englishFont) => set({ englishFont }),
      setFontScale: (fontScale) => set({ fontScale: clampFontScale(fontScale) }),
      setLineSpacing: (lineSpacing) => set({ lineSpacing }),
      setLayout: (context, layout) => set((s) => ({ layouts: { ...s.layouts, [context]: layout } })),
      setNikud: (nikud) => set({ nikud }),
      setKabbalisticName: (kabbalisticName) => set({ kabbalisticName }),
      setInstructions: (instructions) => set({ instructions }),
      setKavanahNotes: (kavanahNotes) => set({ kavanahNotes }),
      setActionMarkers: (actionMarkers) => set({ actionMarkers }),
    }),
    {
      name: TEXT_STYLE_STORAGE_KEY,
      version: TEXT_STYLE_VERSION,
      migrate: migrateTextStyle,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({
        hebrewFont,
        englishFont,
        fontScale,
        lineSpacing,
        layouts,
        nikud,
        kabbalisticName,
        instructions,
        kavanahNotes,
        actionMarkers,
      }): TextStylePrefs => ({
        hebrewFont,
        englishFont,
        fontScale,
        lineSpacing,
        layouts,
        nikud,
        kabbalisticName,
        instructions,
        kavanahNotes,
        actionMarkers,
      }),
    },
  ),
);
