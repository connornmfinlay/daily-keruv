import type { TFunction } from 'i18next';

import type { HolidayItem, HolidayOccurrence } from '../lib/holidays';

/** "Today", "Tomorrow", "In 12 days" or "Happening now" for a holiday occurrence. */
export function holidayWhen(t: TFunction, occurrence: HolidayOccurrence): string {
  if (occurrence.inProgress) return t('holidays.next.underway');
  if (occurrence.daysUntil === 0) return t('holidays.next.today');
  if (occurrence.daysUntil === 1) return t('holidays.next.tomorrow');
  return t('holidays.next.inDays', { count: occurrence.daysUntil });
}

/** "Plan ahead: about 4 weeks" for a prep item with a lead time; null otherwise. */
export function leadLabel(t: TFunction, item: HolidayItem): string | null {
  const days = item.leadDays;
  if (!days) return null;
  return days >= 14
    ? t('holidays.lead.weeks', { count: Math.round(days / 7) })
    : t('holidays.lead.days', { count: days });
}
