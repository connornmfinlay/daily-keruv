import { useRouter } from 'expo-router';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { Language } from '../../i18n/locale';
import type { ResolvedSection, SiddurSectionId } from '../../lib/siddur';
import type { ReaderRow } from '../../lib/siddurReader';
import type { ResolvedTextStyle, TextLayout } from '../../lib/textStyle';
import { useTheme } from '../../theme/ThemeProvider';
import { SectionKavanah } from './SectionKavanah';
import { SiddurRowView } from './SiddurRowView';

type Pending = { key: string; pending: true };
/** The kavanah note, lesson links and compass shown above a section's text. */
type Intro = { key: string; intro: SiddurSectionId };
export type Item = ReaderRow | Pending | Intro;
export type ReaderSection = { key: string; resolved: ResolvedSection; special: boolean; data: Item[] };

type HeaderProps = {
  section: ReaderSection;
  layout: TextLayout;
  styles: ResolvedTextStyle;
  lang: Language;
  /** testID prefix: `section` in the text, `current-section` in the bar pinned above it. */
  idPrefix?: string;
};

/** A section's title, "added today" and "no English" notes. */
export function SectionHeader({ section, layout, styles, lang, idPrefix = 'section' }: HeaderProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, font } = theme;
  const { section: s } = section.resolved;
  return (
    <View
      testID={`${idPrefix}-${section.key}`}
      style={{
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderColor: colors.border,
        borderStartWidth: section.special ? 3 : 0,
        borderStartColor: colors.accent,
      }}
    >
      <Text style={[styles.heading, { textAlign: 'center' }]}>{lang === 'he' ? s.titleHe : s.titleEn}</Text>
      {section.special ? (
        <Text style={{ color: colors.accent, fontSize: font.sm, textAlign: 'center' }}>{t('siddur.addedToday')}</Text>
      ) : null}
      {s.hebrewOnly && layout !== 'he' ? (
        <Text
          testID={`${idPrefix}-${section.key}-no-english`}
          style={{ color: colors.textMuted, fontSize: font.sm, textAlign: 'center' }}
        >
          {t('siddur.noEnglish')}
        </Text>
      ) : null}
    </View>
  );
}

type Props = Omit<HeaderProps, 'idPrefix'> & {
  wide: boolean;
  kavanahNotes: boolean;
  /** The section's top in the scroll content, for jumping to it and the pinned title bar. */
  onLayout: (key: string, y: number) => void;
};

function SectionView({ section, layout, styles, lang, wide, kavanahNotes, onLayout }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing, font } = theme;
  return (
    <View testID={`section-block-${section.key}`} onLayout={(e) => onLayout(section.key, e.nativeEvent.layout.y)}>
      <SectionHeader section={section} layout={layout} styles={styles} lang={lang} />
      {section.data.map((item) =>
        'intro' in item ? (
          <SectionKavanah key={item.key} id={item.intro} lang={lang} notes={kavanahNotes} />
        ) : 'refuahLink' in item ? (
          <Text
            key={item.key}
            testID={`refuah-link-${item.refuahLink}`}
            accessibilityRole="link"
            onPress={() => router.push('/refuah-names')}
            style={{
              color: colors.primary,
              fontSize: font.sm,
              fontWeight: '600',
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
              textAlign: 'center',
            }}
          >
            {t(item.refuahLink === 'add' ? 'refuah.addLink' : 'refuah.editLink')}
          </Text>
        ) : 'pending' in item ? (
          <Text key={item.key} style={{ color: colors.textMuted, fontSize: font.sm, padding: spacing.md }}>
            {t('siddur.sectionPending')}
          </Text>
        ) : (
          <SiddurRowView key={item.key} row={item} layout={layout} styles={styles} wide={wide} />
        ),
      )}
    </View>
  );
}

/**
 * One section of the service with its rows. Memoised: mounting more sections below, or the pinned
 * title changing, does not re-render the sections already on screen.
 */
export const ReaderSectionView = memo(SectionView);
