import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { layoutFor, resolveTextStyle, type ReaderContext, type TextLayout, type ResolvedTextStyle, type TextStylePrefs } from '../lib/textStyle';
import { ensureFont, type FontStatus } from '../services/fonts';
import { useTextStyle } from '../state/textStyle';
import { useTheme } from '../theme/ThemeProvider';

export type ReadingStyle = {
  prefs: TextStylePrefs;
  /** The layout of this reader (see `layoutFor`). */
  layout: TextLayout;
  styles: ResolvedTextStyle;
  /** Status of the chosen Hebrew font; until 'ready' the bundled Frank Ruhl Libre is used. */
  fontStatus: FontStatus | 'loading';
};

/** The user's reading text styles, making sure the chosen Hebrew font is downloaded and loaded. */
export function useReadingStyle(context: ReaderContext = 'books'): ReadingStyle {
  const { theme } = useTheme();
  const hebrewFont = useTextStyle((s) => s.hebrewFont);
  const englishFont = useTextStyle((s) => s.englishFont);
  const fontScale = useTextStyle((s) => s.fontScale);
  const lineSpacing = useTextStyle((s) => s.lineSpacing);
  const layouts = useTextStyle((s) => s.layouts);
  const nikud = useTextStyle((s) => s.nikud);
  const kabbalisticName = useTextStyle((s) => s.kabbalisticName);
  const instructions = useTextStyle((s) => s.instructions);
  const kavanahNotes = useTextStyle((s) => s.kavanahNotes);
  const actionMarkers = useTextStyle((s) => s.actionMarkers);
  // Stable objects, so the readers' memoised rows re-render only when a setting changes.
  const prefs: TextStylePrefs = useMemo(
    () => ({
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
    [hebrewFont, englishFont, fontScale, lineSpacing, layouts, nikud, kabbalisticName, instructions, kavanahNotes, actionMarkers],
  );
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
  const styles = useMemo(
    () => resolveTextStyle(prefs, theme, { hebrewFontReady: fontStatus === 'ready', platform: Platform.OS }),
    [prefs, theme, fontStatus],
  );
  return { prefs, layout: layoutFor(prefs, context), styles, fontStatus };
}
