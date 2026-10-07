import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View, type TextStyle } from 'react-native';

import { splitActionMarks, withoutActionMarks, type RowAction } from '../../lib/siddurActions';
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

/** Text with any action triangle placeholders (see `withActionMarks`). */
const markedText = (seg: Segment) => seg.runs.map((r) => r.text).join('').trim();
const plainText = (seg: Segment) => withoutActionMarks(markedText(seg));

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

/** A row's action triangles: which one is open, and how to toggle one. */
type Marks = { actions: RowAction[]; open: number | null; onToggle: (k: number) => void; rowKey: string };

/** A small pressable triangle; pressing shows (or hides) the action below the segment. */
function Triangle({ k, marks, lang }: { k: number; marks: Marks; lang: 'he' | 'en' }) {
  const { theme } = useTheme();
  const a = marks.actions[k];
  if (!a) return null;
  return (
    <Text
      testID={`${marks.rowKey}-action-${k}`}
      accessibilityRole="button"
      accessibilityLabel={a.action[lang]}
      accessibilityState={{ expanded: marks.open === k }}
      onPress={() => marks.onToggle(k)}
      suppressHighlighting
      style={{ color: theme.colors.accent, fontSize: theme.font.md, fontWeight: '400' }}
    >
      {/* Tap target: padded with no-break spaces inside the pressable Text, glyph a size up. No lineHeight of
          its own: on Android a nested span's lineHeight sets the whole line's, clipping the letters above. */}
      {'\u00A0\u00A0\u2009▼\u2009\u00A0\u00A0\u00A0'}
    </Text>
  );
}

/** Text with its placeholders drawn as triangles (or dropped when there are no marks). */
function marked(text: string, marks: Marks | undefined, lang: 'he' | 'en') {
  return splitActionMarks(text).map((p, i) =>
    typeof p === 'string' ? p : marks ? <Triangle key={`m${i}`} k={p} marks={marks} lang={lang} /> : null,
  );
}

type SegmentProps = {
  seg: Segment;
  lang: Lang;
  styles: ResolvedTextStyle;
  koren: boolean;
  testID: string;
  /** Triangles in the Hebrew text; with `leading`, all of them at the start (English only layout). */
  marks?: Marks;
  leading?: boolean;
};

/** One segment in one language: heading, instruction, collapsible note, or prayer text. */
export function SegmentView({ seg, lang, styles, koren, testID, marks, leading }: SegmentProps) {
  const { t, i18n } = useTranslation();
  const ui: 'he' | 'en' = i18n.language?.startsWith('he') ? 'he' : 'en';
  const lead = leading && marks ? marks.actions.map((_, k) => <Triangle key={`l${k}`} k={k} marks={marks} lang={ui} />) : null;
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
      {toPhraseLines(markedText(seg)).map((line, i) => (
        <Text key={i} style={[base, dir]}>
          {i === 0 ? lead : null}
          {marked(line, marks, ui)}
        </Text>
      ))}
    </View>
  ) : (
    <Text style={[base, dir]}>
      {lead}
      {seg.runs.map((run, i) => (
        <Text key={i} style={runStyle(run, styles)}>
          {marked(run.text, marks, ui)}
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

type VariantProps = {
  lines: VariantLine[];
  styles: ResolvedTextStyle;
  koren: boolean;
  testID: string;
  lang?: Lang;
};

/**
 * Text split into Ya'aleh V'Yavo's occasion lines (Hebrew, or English in the English-only layout):
 * each on its own line under a small label in the UI language; today's highlighted with the insert
 * accent, the others dimmed.
 */
export function VariantLinesView({ lines, styles, koren, testID, lang = 'he' }: VariantProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, font } = theme;
  return (
    <View testID={testID} style={{ gap: spacing.xs }}>
      {lines.map((line, i) => {
        const id = `${testID}-${i}`;
        if (!line.occasion) {
          return <SegmentView key={i} seg={line.seg} lang={lang} styles={styles} koren={koren} testID={id} />;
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
              style={{
                color: today ? colors.accent : colors.textMuted,
                fontSize: font.sm,
                textAlign: lang === 'he' ? 'right' : 'left',
              }}
            >
              {today ? t('siddur.occasionToday', { occasion: name }) : name}
            </Text>
            <SegmentView seg={line.seg} lang={lang} styles={styles} koren={koren} testID={`${id}-text`} />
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
function RowView({ row, layout, styles, wide }: RowProps) {
  const { theme } = useTheme();
  const { t, i18n } = useTranslation();
  const { spacing, colors } = theme;
  const [openAction, setOpenAction] = useState<number | null>(null);
  const koren = layout === 'koren' || layout === 'heEnInstructions';
  if (row.note) return <NoteRowView row={row} layout={layout} styles={styles} />;
  const marks: Marks | undefined = row.actions?.length
    ? { actions: row.actions, open: openAction, onToggle: (k) => setOpenAction((o) => (o === k ? null : k)), rowKey: row.key }
    : undefined;
  const he = row.variants ? (
    <VariantLinesView lines={row.variants} styles={styles} koren={koren} testID={`${row.key}-he`} />
  ) : row.he ? (
    <SegmentView seg={row.he} lang="he" styles={styles} koren={koren} testID={`${row.key}-he`} marks={marks} />
  ) : null;
  // Without Hebrew on screen, the triangles lead the English.
  const en = row.en ? (
    <SegmentView
      seg={row.en}
      lang="en"
      styles={styles}
      koren={koren}
      testID={`${row.key}-en`}
      marks={layout === 'en' ? marks : undefined}
      leading={layout === 'en'}
    />
  ) : null;
  const shown = openAction !== null ? row.actions?.[openAction] : undefined;
  const ui: Lang = i18n.language?.startsWith('he') ? 'he' : 'en';

  let body;
  // Occasion lines carry their own label in the UI language, so no separate instruction block.
  if (layout === 'heEnInstructions' && row.variants) body = he;
  else if (layout === 'heEnInstructions') body = (
    <View style={{ gap: spacing.md }}>
      {englishInstructionBlocks(row).map(({ lang, seg }, i) => (
        <SegmentView
          key={i}
          seg={seg}
          lang={lang}
          styles={styles}
          koren
          testID={`${row.key}-${lang}`}
          marks={lang === 'he' ? marks : undefined}
        />
      ))}
    </View>
  );
  else if (layout === 'he') body = he ?? en;
  else if (layout === 'en' && row.enVariants) body = (
    <VariantLinesView lines={row.enVariants} styles={styles} koren={koren} testID={`${row.key}-en`} lang="en" />
  );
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
      testID={row.insert ? `${row.key}-insert` : row.repetition ? `${row.key}-repetition` : undefined}
      style={{
        paddingHorizontal: spacing.md,
        paddingVertical: koren ? spacing.lg : spacing.sm,
        borderStartWidth: row.insert || row.repetition ? 3 : 0,
        borderColor: row.repetition ? colors.primary : colors.accent,
        // Modim DeRabbanan: a tinted block set apart from the silent Amidah's Modim above it.
        ...(row.repetition ? { backgroundColor: colors.surface } : {}),
        ...(row.repetitionStart ? { marginTop: spacing.md } : {}),
      }}
    >
      {row.repetition && row.repetitionStart ? (
        <Text testID={`${row.key}-repetition-label`} style={[styles.instruction, direction(ui), { color: colors.primary }]}>
          {t(`siddur.repetition.${row.repetition}.start`)}
        </Text>
      ) : null}
      {/* A repetition passage carries its own label, so no "added today" on each of its rows. */}
      {row.insert && !row.repetition ? (
        <Text style={{ color: colors.accent, fontSize: theme.font.sm }}>{t(row.insertLabel ?? 'siddur.addedToday')}</Text>
      ) : null}
      {body}
      {row.repetition && row.repetitionEnd ? (
        <Text testID={`${row.key}-repetition-end`} style={[styles.instruction, direction(ui), { color: colors.primary, marginTop: spacing.sm }]}>
          {t(`siddur.repetition.${row.repetition}.end`)}
        </Text>
      ) : null}
      {shown ? (
        <View testID={`${row.key}-action-text`} style={{ marginTop: spacing.xs }}>
          <Text style={[styles.instruction, direction(ui), { color: colors.text }]}>
            {'▼ '}
            {shown.action[ui]}
          </Text>
          <Text style={[styles.instruction, direction('en'), { fontStyle: 'italic', opacity: 0.8 }]}>{shown.source}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Memoised: rows are heavy text, and the list re-renders them while scrolling. */
export const SiddurRowView = memo(RowView);
