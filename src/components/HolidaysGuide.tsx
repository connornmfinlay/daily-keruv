import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { getHolidays, holidayHebrewDate, upcomingHolidays } from '../lib/holidays';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';
import { holidayWhen } from './holidayLabels';

/** The holidays guide: the next holiday, then every holiday and fast in calendar order. */
export function HolidaysGuide() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const location = useSettings((s) => s.location);
  const [now] = useState(() => new Date());
  const timeZone = location?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const israel = location?.israel ?? false;

  const holidays = useMemo(() => getHolidays(tradition), [tradition]);
  const upcoming = useMemo(() => upcomingHolidays(now, timeZone, israel), [now, timeZone, israel]);
  const rows = upcoming.flatMap((occurrence) => {
    const holiday = holidays.find((h) => h.id === occurrence.id);
    return holiday ? [{ occurrence, holiday }] : [];
  });
  const next = rows[0];

  const title = (h: { titleEn: string; titleHe: string }) => (lang === 'he' ? h.titleHe : h.titleEn);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ paddingTop: theme.spacing.md }}
    >
      <Link href="/calendar" asChild>
        <Pressable
          testID="holidays-calendar-link"
          accessibilityRole="link"
          style={{
            alignSelf: 'flex-start',
            marginHorizontal: theme.spacing.md,
            marginBottom: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
            paddingHorizontal: theme.spacing.md,
            borderRadius: theme.radius.pill,
            borderWidth: 1,
            borderColor: theme.colors.accent,
            backgroundColor: theme.colors.surface,
          }}
        >
          <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
            {t('jcal.guideLink')}
          </Text>
        </Pressable>
      </Link>
      {next ? (
        <Card title={t('holidays.next.title')} testID="holidays-next-card">
          <Link
            href={{ pathname: '/topic/[section]/[id]', params: { section: 'holidays', id: next.holiday.id } }}
            asChild
          >
            <Pressable testID="holidays-next-link" accessibilityRole="link" style={{ gap: theme.spacing.xs }}>
              <Text style={{ color: theme.colors.primary, fontSize: theme.font.xl, fontWeight: '700' }}>
                {title(next.holiday)}
              </Text>
              <Text testID="holidays-next-when" style={{ color: theme.colors.text, fontSize: theme.font.md, fontWeight: '600' }}>
                {holidayWhen(t, next.occurrence)}
              </Text>
              <CardText muted>
                {t('holidays.next.begins', { date: holidayHebrewDate(next.occurrence, lang) })}
              </CardText>
              <CardText>{lang === 'he' ? next.holiday.blurbHe : next.holiday.blurbEn}</CardText>
            </Pressable>
          </Link>
        </Card>
      ) : (
        <Card title={t('holidays.next.title')} testID="holidays-next-card">
          <CardText>{t('holidays.next.empty')}</CardText>
        </Card>
      )}
      <Card title={t('holidays.list')} testID="holidays-list">
        <CardText muted>{t('holidays.intro')}</CardText>
        {rows.map(({ occurrence, holiday }) => (
          <Link
            key={holiday.id}
            href={{ pathname: '/topic/[section]/[id]', params: { section: 'holidays', id: holiday.id } }}
            asChild
          >
            <Pressable
              testID={`holiday-${holiday.id}`}
              accessibilityRole="link"
              style={{
                paddingVertical: theme.spacing.sm,
                borderBottomColor: theme.colors.border,
                borderBottomWidth: 1,
              }}
            >
              <View style={{ gap: 2 }}>
                <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
                  {title(holiday)}
                </Text>
                <CardText muted>
                  {`${holidayHebrewDate(occurrence, lang)} · ${holidayWhen(t, occurrence)}`}
                </CardText>
              </View>
            </Pressable>
          </Link>
        ))}
      </Card>
    </ScrollView>
  );
}
