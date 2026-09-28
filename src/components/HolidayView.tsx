import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import type { Lang } from '../lib/calendar';
import type { Tradition } from '../lib/daily';
import {
  HOLIDAY_LISTS,
  holidayHebrewDate,
  type Holiday,
  type HolidayItem,
  type HolidayOccurrence,
} from '../lib/holidays';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';
import { holidayWhen, leadLabel } from './holidayLabels';

type Props = { holiday: Holiday | null; occurrence: HolidayOccurrence | null; lang: Lang };

/** One holiday: what it is, what to get, what we do and avoid, customs and the siddur pointer. */
export function HolidayView({ holiday, occurrence, lang }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();

  if (!holiday) {
    return (
      <View style={{ padding: theme.spacing.md }}>
        <CardText>{t('guide.notFound')}</CardText>
      </View>
    );
  }

  const tag = (tradition: Tradition) => (
    <Text style={{ color: theme.colors.accent, fontSize: theme.font.sm, fontWeight: '700' }}>
      {t(`guide.tradition.${tradition}`)}
    </Text>
  );

  const item = (list: string, i: number, entry: HolidayItem) => {
    const lead = leadLabel(t, entry);
    return (
      <View key={i} testID={`holiday-${list}-${i}`} style={{ gap: theme.spacing.xs }}>
        {entry.tradition ? tag(entry.tradition) : null}
        <CardText>{entry[lang]}</CardText>
        {lead ? <CardText muted>{lead}</CardText> : null}
        {entry.source ? <CardText muted>{t('guide.source', { source: entry.source })}</CardText> : null}
      </View>
    );
  };

  return (
    <ScrollView
      testID="holiday-detail"
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ paddingVertical: theme.spacing.md }}
    >
      <View style={{ paddingHorizontal: theme.spacing.md, marginBottom: theme.spacing.md, gap: theme.spacing.sm }}>
        <Text
          accessibilityRole="header"
          style={{ color: theme.colors.text, fontSize: theme.font.xl, fontWeight: '600' }}
        >
          {lang === 'he' ? holiday.titleHe : holiday.titleEn}
        </Text>
        {occurrence ? (
          <CardText muted>
            {t('holidays.nextDate', {
              date: holidayHebrewDate(occurrence, lang),
              when: holidayWhen(t, occurrence),
            })}
          </CardText>
        ) : null}
        <CardText>{lang === 'he' ? holiday.blurbHe : holiday.blurbEn}</CardText>
      </View>
      {HOLIDAY_LISTS.map((list) =>
        holiday[list].length > 0 ? (
          <Card key={list} title={t(`holidays.section.${list}`)} testID={`holiday-section-${list}`}>
            {holiday[list].map((entry, i) => item(list, i, entry))}
          </Card>
        ) : null,
      )}
      {holiday.siddur && holiday.siddur.length > 0 ? (
        <Card title={t('holidays.section.siddur')} testID="holiday-section-siddur">
          {holiday.siddur.map((entry, i) => (
            <CardText key={i}>{entry[lang]}</CardText>
          ))}
        </Card>
      ) : null}
      <View style={{ paddingHorizontal: theme.spacing.md }}>
        <CardText muted>{t('guide.disclaimer')}</CardText>
      </View>
    </ScrollView>
  );
}
