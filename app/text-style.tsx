import { useTranslation } from 'react-i18next';
import { I18nManager, ScrollView, Text, View } from 'react-native';

import { Section, Segmented, StepButton, ToggleRow, type Option } from '../src/components/FormControls';
import { useReadingStyle, type ReadingStyle } from '../src/components/useReadingStyle';
import { stripNikud } from '../src/lib/siddurText';
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
  HEBREW_FONTS,
  LAYOUT_CHOICES,
  layoutFor,
  READER_CONTEXTS,
  type EnglishFont,
  type HebrewFontId,
  type InstructionsMode,
  type LineSpacing,
  type ReaderContext,
  type TextLayout,
} from '../src/lib/textStyle';
import { useTextStyle } from '../src/state/textStyle';
import { useTheme } from '../src/theme/ThemeProvider';

// Modeh Ani (traditional liturgy, public domain), split into phrase lines.
const SAMPLE_HE = [
  'מוֹדֶה אֲנִי לְפָנֶיךָ',
  'מֶלֶךְ חַי וְקַיָּם',
  'שֶׁהֶחֱזַרְתָּ בִּי נִשְׁמָתִי בְּחֶמְלָה',
  'רַבָּה אֱמוּנָתֶךָ',
];
// A plain literal translation written for this app.
const SAMPLE_EN = [
  'I give thanks before You,',
  'living and eternal King,',
  'for You have returned my soul to me with compassion;',
  'great is Your faithfulness.',
];

function Preview({ reading: { prefs, styles, layout } }: { reading: ReadingStyle }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const he = prefs.nikud ? SAMPLE_HE : SAMPLE_HE.map(stripNikud);
  const heLines = (lines: string[], centred = false) =>
    lines.map((line, i) => (
      <Text key={`he${i}`} style={[styles.he, centred && { textAlign: 'center' }]}>
        {line}
      </Text>
    ));
  const enLines = (lines: string[], centred = false) =>
    lines.map((line, i) => (
      <Text key={`en${i}`} style={[styles.en, centred && { textAlign: 'center' }]}>
        {line}
      </Text>
    ));

  let body;
  switch (layout) {
    case 'he':
      body = <Text style={styles.he}>{he.join(' ')}</Text>;
      break;
    case 'heEnInstructions':
      body = <View>{heLines(he)}</View>;
      break;
    case 'en':
      body = <Text style={styles.en}>{SAMPLE_EN.join(' ')}</Text>;
      break;
    case 'sideBySide':
      // Hebrew on the right in both UI directions.
      body = (
        <View
          style={{
            flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse',
            gap: theme.spacing.md,
          }}
        >
          <Text style={[styles.he, { flex: 1 }]}>{he.join(' ')}</Text>
          <Text style={[styles.en, { flex: 1 }]}>{SAMPLE_EN.join(' ')}</Text>
        </View>
      );
      break;
    case 'interlinear':
      body = he.map((line, i) => (
        <View key={i}>
          <Text style={styles.he}>{line}</Text>
          <Text style={styles.en}>{SAMPLE_EN[i]}</Text>
        </View>
      ));
      break;
    case 'koren':
      body = (
        <>
          <View>{heLines(he, true)}</View>
          <View>{enLines(SAMPLE_EN, true)}</View>
        </>
      );
      break;
  }

  return (
    <View
      testID="text-style-preview"
      style={{
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.md,
        padding: theme.spacing.md,
        gap: theme.spacing.md,
      }}
    >
      <Text style={[styles.heading, { textAlign: 'center' }]}>{t('textStyle.sampleCaption')}</Text>
      <Text style={[styles.instruction, layout === 'heEnInstructions' && { writingDirection: 'ltr', textAlign: 'left' }]}>{t('textStyle.sampleInstruction', layout === 'heEnInstructions' ? { lng: 'en' } : {})}</Text>
      {body}
    </View>
  );
}

export default function TextStyleScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const s = useTextStyle();
  const reading = useReadingStyle('siddur');
  const { fontStatus } = reading;

  const hebrewFonts: Option<HebrewFontId>[] = HEBREW_FONTS.map((id) => ({
    value: id,
    label: t(`textStyle.hebrewFont.${id}`),
  }));
  const englishFonts: Option<EnglishFont>[] = [
    { value: 'serif', label: t('textStyle.englishFont.serif') },
    { value: 'sans', label: t('textStyle.englishFont.sans') },
  ];
  const spacings: Option<LineSpacing>[] = (['compact', 'normal', 'airy'] as const).map((v) => ({
    value: v,
    label: t(`textStyle.lineSpacing.${v}`),
  }));
  const layoutOptions = (context: ReaderContext): Option<TextLayout>[] =>
    LAYOUT_CHOICES.filter((v) => v !== 'heEnInstructions' || context === 'siddur').map((v) => ({
      value: v,
      label: t(`textStyle.layout.${v}`),
    }));
  const instructionModes: Option<InstructionsMode>[] = (['full', 'basic'] as const).map((v) => ({
    value: v,
    label: t(`textStyle.instructions.${v}`),
  }));
  const muted = { color: theme.colors.textMuted, fontSize: theme.font.sm };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md }}
    >
      <Section title={t('textStyle.preview')}>
        <Preview reading={reading} />
      </Section>
      <Section title={t('textStyle.hebrewFont.label')}>
        <Segmented testID="hebrew-font" options={hebrewFonts} value={s.hebrewFont} onChange={s.setHebrewFont} />
        {fontStatus !== 'ready' ? (
          <Text testID="font-status" style={muted}>
            {t(`textStyle.fontStatus.${fontStatus}`)}
          </Text>
        ) : null}
      </Section>
      <Section title={t('textStyle.englishFont.label')}>
        <Segmented testID="english-font" options={englishFonts} value={s.englishFont} onChange={s.setEnglishFont} />
      </Section>
      <Section title={t('textStyle.fontSize.label')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
          <StepButton
            testID="font-smaller"
            label={t('textStyle.fontSize.smaller')}
            symbol="−"
            disabled={s.fontScale <= FONT_SCALE_MIN}
            onPress={() => s.setFontScale(s.fontScale - FONT_SCALE_STEP)}
          />
          <Text testID="font-scale" style={{ color: theme.colors.text, fontSize: theme.font.md }}>
            {t('textStyle.fontSize.value', { percent: Math.round(s.fontScale * 100) })}
          </Text>
          <StepButton
            testID="font-larger"
            label={t('textStyle.fontSize.larger')}
            symbol="+"
            disabled={s.fontScale >= FONT_SCALE_MAX}
            onPress={() => s.setFontScale(s.fontScale + FONT_SCALE_STEP)}
          />
        </View>
      </Section>
      <Section title={t('textStyle.lineSpacing.label')}>
        <Segmented testID="line-spacing" options={spacings} value={s.lineSpacing} onChange={s.setLineSpacing} />
      </Section>
      {READER_CONTEXTS.map((c) => (
        <Section key={c} title={t(`textStyle.layout.for.${c}`)}>
          <Segmented
            testID={`layout-${c}`}
            options={layoutOptions(c)}
            value={layoutFor(s, c)}
            onChange={(v) => s.setLayout(c, v)}
          />
        </Section>
      ))}
      <Section title={t('textStyle.instructions.label')}>
        <Segmented testID="instructions" options={instructionModes} value={s.instructions} onChange={s.setInstructions} />
        <Text style={muted}>{t('textStyle.instructions.hint')}</Text>
        <ToggleRow
          label={t('textStyle.kavanahNotes')}
          testID="kavanah-notes"
          value={s.kavanahNotes}
          onValueChange={s.setKavanahNotes}
        />
        <ToggleRow
          label={t('textStyle.actionMarkers')}
          testID="action-markers"
          value={s.actionMarkers}
          onValueChange={s.setActionMarkers}
        />
        <Text style={muted}>{t('textStyle.actionMarkersHint')}</Text>
      </Section>
      <Section title={t('textStyle.hebrewText')}>
        <ToggleRow label={t('textStyle.nikud')} testID="nikud" value={s.nikud} onValueChange={s.setNikud} />
        <ToggleRow
          label={t('textStyle.kabbalisticName')}
          testID="kabbalistic-name"
          value={s.kabbalisticName}
          onValueChange={s.setKabbalisticName}
        />
        <Text style={muted}>{t('textStyle.kabbalisticNameHint')}</Text>
      </Section>
    </ScrollView>
  );
}
