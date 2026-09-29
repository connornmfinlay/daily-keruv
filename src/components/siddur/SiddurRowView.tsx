import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View, type TextStyle } from 'react-native';

import { englishInstructionBlocks, type SiddurRow } from '../../lib/siddurReader';
import type { VariantLine } from '../../lib/siddurVariants';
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

type VariantProps = { lines: VariantLine[]; styles: ResolvedTextStyle; koren: boolean; testID: string };

/**
 * Hebrew split into Ya'aleh V'Yavo's occasion lines: each on its own line under a small label in
 * the UI language; today's highlighted with the insert accent, the others dimmed.
 */
export function VariantLinesView({ lines, styles, koren, testID }: VariantProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, font } = theme;
  return (
    <View testID={testID} style={{ gap: spacing.xs }}>
      {lines.map((line, i) => {
        const id = `${testID}-${i}`;
        if (!line.occasion) {
          return <SegmentView key={i} seg={line.seg} lang="he" styles={styles} koren={koren} testID={id} />;
        }
        const today = line.state === 'today';
        const name = t(`siddur.occasion.${line.occasion}`);
        return (
          <View
            key={i}
            testID={`${id}-${line.state}`}
            style={{
              opacity: line.state === 'other' ? 0.45 : 1,
              borderStartWidth: today ? 3 : 1,
              borderColor: today ? colors.accent : colors.border,
              paddingStart: spacing.sm,
            }}
          >
            <Text
              testID={`${id}-label`}
              style={{ color: today ? colors.accent : colors.textMuted, fontSize: font.sm, textAlign: 'right' }}
            >
              {today ? t('siddur.occasionToday', { occasion: name }) : name}
            </Text>
            <SegmentView seg={line.seg} lang="he" styles={styles} koren={koren} testID={`${id}-text`} />
          </View>
        );
      })}
    </View>
  );
}

type RowProps = { row: SiddurRow; layout: TextLayout; styles: ResolvedTextStyle; wide: boolean };

/** A bundled instruction (e.g. when to bow): small and muted, with a thin marker and its source. */
function NoteRowView({ row, layout, styles }: Omit<RowProps, 'wide'>) {
  const { theme } = useTheme();
  const { spacing, colors } = theme;
  const langs: Lang[] = layout === 'heEnInstructions'
    ? englishInstructionBlocks(row).map((block) => block.lang)
    : layout === 'he' ? ['he'] : layout === 'en' ? ['en'] : ['he', 'en'];
  const source = (row.en ?? row.he)?.footnotes[0];
  return (
    <View
      testID={`${row.key}-note`}
      style={{
        marginHorizontal: spacing.md,
        marginVertical: spacing.xs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        gap: spacing.xs,
        borderStartWidth: 2,
        borderColor: colors.textMuted,
      }}
    >
      {langs.map((lang) => {
        const seg = row[lang];
        return seg ? (
          <Text key={lang} testID={`${row.key}-${lang}`} style={[styles.instruction, direction(lang)]}>
            {plainText(seg)}
          </Text>
        ) : null;
      })}
      {/* The source (in English) once, after the last language shown. */}
      {source ? (
        <Text
          testID={`${row.key}-source`}
          style={[styles.instruction, direction('en'), { fontStyle: 'italic', opacity: 0.8 }]}
        >
          {source}
        </Text>
      ) : null}
    </View>
  );
}

/** A segment's Hebrew and/or English in the chosen layout; today's inserts get a gold marker. */
export function SiddurRowView({ row, layout, styles, wide }: RowProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { spacing, colors } = theme;
  const koren = layout === 'koren' || layout === 'heEnInstructions';
  if (row.note) return <NoteRowView row={row} layout={layout} styles={styles} />;
  const he = row.variants ? (
    <VariantLinesView lines={row.variants} styles={styles} koren={koren} testID={`${row.key}-he`} />
  ) : row.he ? (
    <SegmentView seg={row.he} lang="he" styles={styles} koren={koren} testID={`${row.key}-he`} />
  ) : null;
  const en = row.en ? (
    <SegmentView seg={row.en} lang="en" styles={styles} koren={koren} testID={`${row.key}-en`} />
  ) : null;

  let body;
  // Occasion lines carry their own label in the UI language, so no separate instruction block.
  if (layout === 'heEnInstructions' && row.variants) body = he;
  else if (layout === 'heEnInstructions') body = (
    <View style={{ gap: spacing.md }}>
      {englishInstructionBlocks(row).map(({ lang, seg }, i) => (
        <SegmentView key={i} seg={seg} lang={lang} styles={styles} koren testID={`${row.key}-${lang}`} />
      ))}
    </View>
  );
  else if (layout === 'he') body = he ?? en;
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
        <Text style={{ color: colors.accent, fontSize: theme.font.sm }}>{t(row.insertLabel ?? 'siddur.addedToday')}</Text>
      ) : null}
      {body}
    </View>
  );
}
