import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { resolveTextStyle, type ResolvedTextStyle, type TextStylePrefs } from '../lib/textStyle';
import { ensureFont, type FontStatus } from '../services/fonts';
import { useTextStyle } from '../state/textStyle';
import { useTheme } from '../theme/ThemeProvider';

export type ReadingStyle = {
  prefs: TextStylePrefs;
  styles: ResolvedTextStyle;
  /** Status of the chosen Hebrew font; until 'ready' the bundled Frank Ruhl Libre is used. */
  fontStatus: FontStatus | 'loading';
};

/** The user's reading text styles, making sure the chosen Hebrew font is downloaded and loaded. */
export function useReadingStyle(): ReadingStyle {
  const { theme } = useTheme();
  const hebrewFont = useTextStyle((s) => s.hebrewFont);
  const englishFont = useTextStyle((s) => s.englishFont);
  const fontScale = useTextStyle((s) => s.fontScale);
  const lineSpacing = useTextStyle((s) => s.lineSpacing);
  const layout = useTextStyle((s) => s.layout);
  const nikud = useTextStyle((s) => s.nikud);
  const kabbalisticName = useTextStyle((s) => s.kabbalisticName);
  const prefs: TextStylePrefs = {
    hebrewFont,
    englishFont,
    fontScale,
    lineSpacing,
    layout,
    nikud,
    kabbalisticName,
  };
  const [status, setStatus] = useState<{ font: string; value: FontStatus } | null>(null);

  useEffect(() => {
    let active = true;
    void ensureFont(hebrewFont).then((value) => {
      if (active) setStatus({ font: hebrewFont, value });
    });
    return () => {
      active = false;
    };
  }, [hebrewFont]);

  const fontStatus = status?.font === hebrewFont ? status.value : 'loading';
  const styles = resolveTextStyle(prefs, theme, {
    hebrewFontReady: fontStatus === 'ready',
    platform: Platform.OS,
  });
  return { prefs, styles, fontStatus };
}
