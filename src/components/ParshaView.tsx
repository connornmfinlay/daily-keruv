import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { PARSHA_BOOK_ID } from '../content/books';
import type { Lang } from '../lib/calendar';
import { holidayTitle } from '../lib/holidays';
import {
  formatReadingRefs,
  formatRef,
  formatWeekRange,
  getParshaWeek,
  holidayReadingSummary,
  loadParsha,
  type ParshaContent,
} from '../lib/parsha';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  date: Date;
  israel: boolean;
  lang: Lang;
  /** Show these parshiot instead of the week's (for example, from a search result). */
  ids?: string[];
};

/** This week's parsha: recap, big ideas and a question for the couple. Combined parshiot show both. */
export function ParshaView({ date, israel, lang, ids }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const week = getParshaWeek(date, israel);
  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const body = { color: theme.colors.text, fontSize: theme.font.md, lineHeight: theme.font.md * 1.5, ...dir };
  const label = { color: theme.colors.accent, fontSize: theme.font.sm, fontWeight: '700', ...dir } as const;

  const section = (p: ParshaContent) => (
    <View
      key={p.id}
      testID={`parsha-${p.id}`}
      style={{
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.md,
        padding: theme.spacing.md,
        gap: theme.spacing.sm,
      }}
    >
      <Text accessibilityRole="header" style={{ color: theme.colors.text, fontSize: theme.font.xl, fontWeight: '600', ...dir }}>
        {he ? p.titleHe : p.titleEn}
      </Text>
      {he ? null : <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.md }}>{p.titleHe}</Text>}
      <Text style={label}>{t('parsha.recap')}</Text>
      <Text style={body}>{he ? p.recapHe : p.recapEn}</Text>
      <Text style={label}>{t('parsha.themes')}</Text>
      {p.themes.map((idea, i) => (
        <Text key={i} style={body}>
          {'• '}
          {he ? idea.he : idea.en}
        </Text>
      ))}
      <Text style={label}>{t('parsha.question')}</Text>
      <Text style={{ ...body, fontStyle: 'italic' }}>{he ? p.questionHe : p.questionEn}</Text>
      <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, ...dir }}>
        {t('parsha.where', { ref: formatRef(p.refs[0], lang) })}
      </Text>
      <Pressable
        testID={`parsha-read-${p.id}`}
        accessibilityRole="button"
        onPress={() =>
          router.push({ pathname: '/learn/[bookId]', params: { bookId: PARSHA_BOOK_ID, ref: p.refs[0] } })
        }
        style={{
          alignSelf: 'flex-start',
          paddingVertical: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          borderColor: theme.colors.primary,
        }}
      >
        <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
          {t('parsha.readIt')}
        </Text>
      </Pressable>
    </View>
  );

  const holidaySummary = week.reading ? holidayReadingSummary(week.reading, lang) : null;
  const shown = ids ?? week.ids;
  const parts = shown.map((id) => loadParsha(id));

  return (
    <ScrollView
      testID="parsha-screen"
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
    >
      {ids ? null : (
        <Text testID="parsha-week" style={{ color: theme.colors.textMuted, fontSize: theme.font.md, ...dir }}>
          {t('parsha.week', { range: formatWeekRange(week, lang) })}
        </Text>
      )}
      {!ids && week.holiday ? (
        week.reading ? (
          <View testID="parsha-holiday" style={{ gap: theme.spacing.sm }}>
            <Text accessibilityRole="header" style={{ ...body, fontWeight: '600' }}>
              {t('home.parsha.holidayNamed', { holiday: holidayTitle(week.reading.holidayId, lang) })}
            </Text>
            {week.reading.refs.length > 0 ? (
              <Text style={body}>{t('home.parsha.reading', { ref: formatReadingRefs(week.reading, lang) })}</Text>
            ) : null}
            {holidaySummary ? (
              <>
                <Text style={label}>{t('parsha.holidayAbout')}</Text>
                <Text testID="parsha-holiday-summary" style={body}>
                  {holidaySummary}
                </Text>
              </>
            ) : null}
          </View>
        ) : (
          <Text style={body}>{t('parsha.holiday')}</Text>
        )
      ) : null}
      {parts.map((p, i) => (p ? section(p) : <Text key={shown[i]} style={body}>{t('parsha.missing')}</Text>))}
    </ScrollView>
  );
}
