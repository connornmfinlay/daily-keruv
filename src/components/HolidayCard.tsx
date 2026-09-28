import { Link } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import type { Lang } from '../lib/calendar';
import {
  getHolidays,
  holidayHebrewDate,
  isPrepOverdue,
  nextPrepItems,
  prepCardOccurrence,
  prepYearKey,
  upcomingHolidays,
} from '../lib/holidays';
import { isInRestWindow } from '../lib/shabbat';
import { holidayTickKey, useHolidayChecklist } from '../state/holidayChecklist';
import { useSettings } from '../state/settings';
import { Card, CardText } from './Card';
import { holidayWhen } from './holidayLabels';

/**
 * Home card for the lead-up to a holiday or fast: it appears only within 21 days, shows
 * up to three things still to get, and never during Shabbat or Yom Tov.
 */
export function HolidayCard({ now, lang }: { now: Date; lang: Lang }) {
  const { t } = useTranslation();
  const location = useSettings((s) => s.location);
  const tradition = useSettings((s) => s.tradition);
  const candleLightingMinutes = useSettings((s) => s.candleLightingMinutes);
  const havdalahMinutes = useSettings((s) => s.havdalahMinutes);
  const ticks = useHolidayChecklist((s) => s.done);

  const timeZone = location?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const israel = location?.israel ?? false;
  const dayKey = now.toLocaleDateString('en-CA', { timeZone });
  const occurrence = useMemo(
    () => prepCardOccurrence(upcomingHolidays(now, timeZone, israel)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recompute once per civil day
    [dayKey, timeZone, israel],
  );
  if (!occurrence) return null;
  if (location && isInRestWindow(now, location, { candleLightingMinutes, havdalahMinutes })) return null;
  const holiday = getHolidays(tradition).find((h) => h.id === occurrence.id);
  if (!holiday) return null;

  const yearKey = prepYearKey(occurrence);
  const items = nextPrepItems(holiday, (i) => ticks[holidayTickKey(yearKey, i.n ?? 0)] === true);
  return (
    <Link
      href={{ pathname: '/topic/[section]/[id]', params: { section: 'holidays', id: holiday.id } }}
      asChild
    >
      <Pressable testID="holiday-card-link" accessibilityRole="button">
        <Card title={lang === 'he' ? holiday.titleHe : holiday.titleEn} testID="holiday-card">
          <CardText strong>
            {holidayWhen(t, occurrence)} · {holidayHebrewDate(occurrence, lang)}
          </CardText>
          {items.length === 0 ? (
            <View testID="holiday-card-ready">
              <CardText>{t('holidays.prep.ready')}</CardText>
            </View>
          ) : (
            items.map((item) => (
              <View key={item.n} testID={`holiday-card-item-${item.n}`}>
                <CardText>
                  {'• '}
                  {item[lang]}
                  {isPrepOverdue(item, occurrence.daysUntil) ? ` (${t('holidays.prep.soon')})` : ''}
                </CardText>
              </View>
            ))
          )}
          <CardText muted>{t('holidays.prep.open')}</CardText>
        </Card>
      </Pressable>
    </Link>
  );
}
