import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  clampFontScale,
  type EnglishFont,
  type HebrewFontId,
  type LineSpacing,
  type TextLayout,
  type TextStylePrefs,
} from '../lib/textStyle';

export type TextStyleState = TextStylePrefs & {
  setHebrewFont: (hebrewFont: HebrewFontId) => void;
  setEnglishFont: (englishFont: EnglishFont) => void;
  /** Clamped to 0.8–1.8 and rounded to 0.1 steps. */
  setFontScale: (fontScale: number) => void;
  setLineSpacing: (lineSpacing: LineSpacing) => void;
  setLayout: (layout: TextLayout) => void;
  setNikud: (nikud: boolean) => void;
  setKabbalisticName: (kabbalisticName: boolean) => void;
};

export const TEXT_STYLE_STORAGE_KEY = 'daily-keruv/text-style';

export const DEFAULT_TEXT_STYLE: TextStylePrefs = {
  hebrewFont: 'frankRuhl',
  englishFont: 'serif',
  fontScale: 1,
  lineSpacing: 'normal',
  layout: 'koren',
  nikud: true,
  kabbalisticName: false,
};

export const useTextStyle = create<TextStyleState>()(
  persist(
    (set) => ({
      ...DEFAULT_TEXT_STYLE,
      setHebrewFont: (hebrewFont) => set({ hebrewFont }),
      setEnglishFont: (englishFont) => set({ englishFont }),
      setFontScale: (fontScale) => set({ fontScale: clampFontScale(fontScale) }),
      setLineSpacing: (lineSpacing) => set({ lineSpacing }),
      setLayout: (layout) => set({ layout }),
      setNikud: (nikud) => set({ nikud }),
      setKabbalisticName: (kabbalisticName) => set({ kabbalisticName }),
    }),
    {
      name: TEXT_STYLE_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({
        hebrewFont,
        englishFont,
        fontScale,
        lineSpacing,
        layout,
        nikud,
        kabbalisticName,
      }): TextStylePrefs => ({
        hebrewFont,
        englishFont,
        fontScale,
        lineSpacing,
        layout,
        nikud,
        kabbalisticName,
      }),
    },
  ),
);
