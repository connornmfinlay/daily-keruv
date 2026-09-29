import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { Tradition } from '../../lib/daily';
import { filterRema, splitRema, type GlossPart } from '../../lib/reading';
import { parseSegment, stripCantillation, stripNikud, type RunStyle } from '../../lib/siddurText';
import type { ReadingTextStyle, ResolvedTextStyle } from '../../lib/textStyle';
import { useTheme } from '../../theme/ThemeProvider';
import { useReadingStyle } from '../useReadingStyle';

type Props = {
  /** The chunk's segments; `en` may be empty (Hebrew only). */
  he: readonly string[];
  en: readonly string[];
  /** Mark (Ashkenazi) or hide (Sephardi) the Rema's glosses. */
  remaGlosses?: boolean;
  tradition: Tradition;
  /** Optional label shown before each segment (e.g. verse numbers). */
  labels?: readonly string[];
};

function runStyle(style: RunStyle, base: ReadingTextStyle, styles: ResolvedTextStyle): ReadingTextStyle {
  switch (style) {
    case 'bold':
      return { ...base, fontWeight: '700' };
    case 'instruction':
      return styles.instruction;
    case 'heading':
      return styles.heading;
    default:
      return base;
  }
}

/**
 * One chunk of a book in the user's reading styles: a single column, Hebrew and/or English by
 * the layout preference (Hebrew only / English only / both, segment by segment).
 */
export function ReadingText({ he, en, remaGlosses, tradition, labels }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { prefs, styles } = useReadingStyle();
  const hasHe = he.some((s) => s.trim());
  const hasEn = en.some((s) => s.trim());
  const hebrewOnly = prefs.layout === 'he' || prefs.layout === 'heEnInstructions';
  const showHe = prefs.layout !== 'en' || !hasEn;
  const showEn = hasEn && (!hebrewOnly || !hasHe);
  const heText = (s: string) => (prefs.nikud ? stripCantillation(s) : stripNikud(s));

  const parts = (segment: string, lang: 'he' | 'en'): GlossPart[] =>
    remaGlosses ? filterRema(splitRema(segment, lang), tradition) : [{ text: segment, rema: false }];

  const renderPart = (part: GlossPart, lang: 'he' | 'en', key: string) => {
    const base = lang === 'he' ? styles.he : styles.en;
    const seg = parseSegment(part.text, lang);
    const body = (
      <Text key={key} style={base}>
        {seg.runs.map((r, i) => (
          <Text key={i} style={runStyle(r.style, base, styles)}>
            {lang === 'he' ? heText(r.text) : r.text}
          </Text>
        ))}
      </Text>
    );
    if (!part.rema) return body;
    return (
      <View
        key={key}
        testID="rema-gloss"
        style={{
          borderStartWidth: 3,
          borderColor: theme.colors.accent,
          paddingStart: theme.spacing.sm,
          backgroundColor: theme.colors.surfaceAlt,
          borderRadius: theme.radius.sm,
        }}
      >
        <Text style={styles.instruction}>{t('learn.rema')}</Text>
        {body}
      </View>
    );
  };

  const count = Math.max(he.length, en.length);
  return (
    <View testID="reading-text" style={{ gap: theme.spacing.md }}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ gap: theme.spacing.xs }}>
          {labels?.[i] ? (
            <Text testID="reading-label" style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, fontWeight: '600' }}>
              {labels[i]}
            </Text>
          ) : null}
          {showHe && he[i] ? parts(he[i], 'he').map((p, j) => renderPart(p, 'he', `he${j}`)) : null}
          {showEn && en[i] ? parts(en[i], 'en').map((p, j) => renderPart(p, 'en', `en${j}`)) : null}
        </View>
      ))}
    </View>
  );
}
