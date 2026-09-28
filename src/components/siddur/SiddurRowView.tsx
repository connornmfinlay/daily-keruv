import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View, type TextStyle } from 'react-native';

import type { SiddurRow } from '../../lib/siddurReader';
import { toPhraseLines, type Run, type Segment } from '../../lib/siddurText';
import type { ResolvedTextStyle, TextLayout } from '../../lib/textStyle';
import { useTheme } from '../../theme/ThemeProvider';

type Lang = 'he' | 'en';

const direction = (lang: Lang): TextStyle =>
  lang === 'he'
    ? { writingDirection: 'rtl', textAlign: 'right' }
    : { writingDirection: 'ltr', textAlign: 'left' };

const plainText = (seg: Segment) => seg.runs.map((r) => r.text).join('').trim();

function runStyle(run: Run, styles: ResolvedTextStyle): TextStyle | undefined {
  switch (run.style) {
    case 'bold':
      return { fontWeight: '700' };
    case 'instruction':
      return { fontSize: styles.instruction.fontSize, color: styles.instruction.color };
    case 'heading':
      return { color: styles.heading.color, fontWeight: '700' };
    default:
      return undefined;
  }
}

function Toggle({ label, onPress, testID }: { label: string; onPress: () => void; testID: string }) {
  const { theme } = useTheme();
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} hitSlop={8}>
      <Text style={{ color: theme.colors.primary, fontSize: theme.font.sm }}>{label}</Text>
    </Pressable>
  );
}

type SegmentProps = { seg: Segment; lang: Lang; styles: ResolvedTextStyle; koren: boolean; testID: string };

/** One segment in one language: heading, instruction, collapsible note, or prayer text. */
export function SegmentView({ seg, lang, styles, koren, testID }: SegmentProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [footnotes, setFootnotes] = useState(false);
  const dir = direction(lang);
  const base = lang === 'he' ? styles.he : styles.en;

  if (seg.kind === 'heading') {
    return <Text testID={testID} style={[styles.heading, dir]}>{plainText(seg)}</Text>;
  }
  if (seg.kind === 'instruction') {
    return <Text testID={testID} style={[styles.instruction, dir]}>{plainText(seg)}</Text>;
  }
  if (seg.kind === 'note') {
    return (
      <View testID={testID} style={{ alignItems: lang === 'he' ? 'flex-end' : 'flex-start' }}>
        <Toggle
          testID={`${testID}-toggle`}
          label={open ? t('siddur.hideNote') : t('siddur.showNote')}
          onPress={() => setOpen((o) => !o)}
        />
        {open ? <Text style={[styles.instruction, dir]}>{plainText(seg)}</Text> : null}
      </View>
    );
  }

  const body = koren ? (
    <View style={{ paddingHorizontal: 24 }}>
      {toPhraseLines(plainText(seg)).map((line, i) => (
        <Text key={i} style={[base, dir]}>
          {line}
        </Text>
      ))}
    </View>
  ) : (
    <Text style={[base, dir]}>
      {seg.runs.map((run, i) => (
        <Text key={i} style={runStyle(run, styles)}>
          {run.text}
        </Text>
      ))}
    </Text>
  );

  return (
    <View testID={testID}>
      {body}
      {seg.footnotes.length ? (
        <View style={{ alignItems: lang === 'he' ? 'flex-end' : 'flex-start' }}>
          <Toggle
            testID={`${testID}-footnote`}
            label={footnotes ? '*' : `* ${t('siddur.footnote')}`}
            onPress={() => setFootnotes((o) => !o)}
          />
          {footnotes
            ? seg.footnotes.map((f, i) => (
                <Text key={i} style={[styles.instruction, dir]}>
                  {f}
                </Text>
              ))
            : null}
        </View>
      ) : null}
    </View>
  );
}

type RowProps = { row: SiddurRow; layout: TextLayout; styles: ResolvedTextStyle; wide: boolean };

/** A segment's Hebrew and/or English in the chosen layout; today's inserts get a gold marker. */
export function SiddurRowView({ row, layout, styles, wide }: RowProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { spacing, colors } = theme;
  const koren = layout === 'koren';
  const he = row.he ? (
    <SegmentView seg={row.he} lang="he" styles={styles} koren={koren} testID={`${row.key}-he`} />
  ) : null;
  const en = row.en ? (
    <SegmentView seg={row.en} lang="en" styles={styles} koren={koren} testID={`${row.key}-en`} />
  ) : null;

  let body;
  if (layout === 'he') body = he ?? en;
  else if (layout === 'en') body = en ?? he;
  else if (layout === 'sideBySide' && wide && he && en) {
    // Hebrew on the right, facing the English.
    body = (
      <View testID={`${row.key}-columns`} style={{ flexDirection: 'row-reverse', gap: spacing.md }}>
        <View style={{ flex: 1 }}>{he}</View>
        <View style={{ flex: 1 }}>{en}</View>
      </View>
    );
  } else {
    // Interlinear, Koren, and side by side on a phone: Hebrew then English, block by block.
    body = (
      <View style={{ gap: koren ? spacing.md : spacing.xs }}>
        {he}
        {en}
      </View>
    );
  }

  return (
    <View
      testID={row.insert ? `${row.key}-insert` : undefined}
      style={{
        paddingHorizontal: spacing.md,
        paddingVertical: koren ? spacing.lg : spacing.sm,
        borderStartWidth: row.insert ? 3 : 0,
        borderColor: colors.accent,
      }}
    >
      {row.insert ? (
        <Text style={{ color: colors.accent, fontSize: theme.font.sm }}>{t('siddur.addedToday')}</Text>
      ) : null}
      {body}
    </View>
  );
}
