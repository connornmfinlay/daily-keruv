import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { Section, Segmented, type Option } from '../src/components/FormControls';
import { useReadingStyle, type ReadingStyle } from '../src/components/useReadingStyle';
import { stripNikud } from '../src/lib/siddurText';
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
  HEBREW_FONTS,
  type EnglishFont,
  type HebrewFontId,
  type LineSpacing,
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

function Preview({ reading: { prefs, styles } }: { reading: ReadingStyle }) {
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
  switch (prefs.layout) {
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
      <Text style={[styles.instruction, prefs.layout === 'heEnInstructions' && { writingDirection: 'ltr', textAlign: 'left' }]}>{t('textStyle.sampleInstruction', prefs.layout === 'heEnInstructions' ? { lng: 'en' } : {})}</Text>
      {body}
    </View>
  );
}

function ToggleRow({
  label,
  testID,
  value,
  onValueChange,
}: {
  label: string;
  testID: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const { theme } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: theme.spacing.md,
      }}
    >
      <Text style={{ color: theme.colors.text, fontSize: theme.font.md, flex: 1 }}>{label}</Text>
      <Switch testID={testID} accessibilityLabel={label} value={value} onValueChange={onValueChange} />
    </View>
  );
}

function StepButton({
  label,
  symbol,
  testID,
  disabled,
  onPress,
}: {
  label: string;
  symbol: string;
  testID: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Text style={{ color: theme.colors.text, fontSize: theme.font.lg }}>{symbol}</Text>
    </Pressable>
  );
}

export default function TextStyleScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const s = useTextStyle();
  const reading = useReadingStyle();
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
  const layouts: Option<TextLayout>[] = (
    ['koren', 'he', 'heEnInstructions', 'en', 'sideBySide', 'interlinear'] as const
  ).map((v) => ({ value: v, label: t(`textStyle.layout.${v}`) }));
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
      <Section title={t('textStyle.layout.label')}>
        <Segmented testID="layout" options={layouts} value={s.layout} onChange={s.setLayout} />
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
