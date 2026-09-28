import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Lang } from '../lib/calendar';
import type { Tradition } from '../lib/daily';
import {
  HOLIDAY_LISTS,
  holidayHebrewDate,
  isPrepOverdue,
  prepYearKey,
  type Holiday,
  type HolidayItem,
  type HolidayOccurrence,
} from '../lib/holidays';
import { holidayTickKey, useHolidayChecklist } from '../state/holidayChecklist';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';
import { holidayWhen, leadLabel } from './holidayLabels';

type Props = { holiday: Holiday | null; occurrence: HolidayOccurrence | null; lang: Lang };

/** One holiday: what it is, what to get, what we do and avoid, customs and the siddur pointer. */
export function HolidayView({ holiday, occurrence, lang }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const ticks = useHolidayChecklist((s) => s.done);
  const toggle = useHolidayChecklist((s) => s.toggle);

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

  const yearKey = occurrence ? prepYearKey(occurrence) : null;

  const prepItem = (i: number, entry: HolidayItem) => {
    const n = entry.n ?? i;
    const on = yearKey !== null && ticks[holidayTickKey(yearKey, n)] === true;
    const soon = !on && occurrence !== null && !occurrence.inProgress && isPrepOverdue(entry, occurrence.daysUntil);
    const lead = leadLabel(t, entry);
    return (
      <Pressable
        key={i}
        testID={`holiday-prep-${i}`}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: on }}
        disabled={yearKey === null}
        onPress={() => {
          if (yearKey === null) return;
          toggle(yearKey, n);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }}
        style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, paddingVertical: theme.spacing.xs }}
      >
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: theme.radius.sm,
            borderWidth: 2,
            borderColor: on ? theme.colors.primary : theme.colors.border,
            backgroundColor: on ? theme.colors.primary : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {on ? (
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
              <Path d="m5 12.5 4.5 4.5L19 7" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          ) : null}
        </View>
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          {entry.tradition ? tag(entry.tradition) : null}
          <Text
            style={{
              color: on ? theme.colors.textMuted : theme.colors.text,
              fontSize: theme.font.md,
              textDecorationLine: on ? 'line-through' : 'none',
            }}
          >
            {entry[lang]}
          </Text>
          {soon ? (
            <Text
              testID={`holiday-prep-soon-${i}`}
              style={{ color: theme.colors.accent, fontSize: theme.font.sm, fontWeight: '600' }}
            >
              {t('holidays.prep.soon')}
            </Text>
          ) : lead && !on ? (
            <CardText muted>{lead}</CardText>
          ) : null}
          {entry.source ? <CardText muted>{t('guide.source', { source: entry.source })}</CardText> : null}
        </View>
      </Pressable>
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
            {list === 'prep' ? <CardText muted>{t('holidays.prep.intro')}</CardText> : null}
            {holiday[list].map((entry, i) => (list === 'prep' ? prepItem(i, entry) : item(list, i, entry)))}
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
