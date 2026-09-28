import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { Lang } from '../../lib/calendar';
import type { CalendarDay, CalendarEvent } from '../../lib/jewishCalendar';
import { formatTime } from '../../lib/time';
import { useTheme } from '../../theme/ThemeProvider';
import { MARK_GLYPHS, markColor, markKey } from './marks';

type Props = {
  day: CalendarDay;
  lang: Lang;
  timeZone: string;
  /** False until the user has set a location: times need one. */
  showTimes: boolean;
  testID?: string;
};

function EventRow({ event, lang, timeZone, showTimes }: { event: CalendarEvent } & Omit<Props, 'day'>) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const muted = { color: theme.colors.textMuted, fontSize: theme.font.sm, ...dir };
  const key = markKey(event);
  const title = he ? event.he : event.en;

  const heading = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
      <Text accessibilityElementsHidden style={{ color: markColor(theme, key), fontSize: theme.font.md }}>
        {MARK_GLYPHS[key]}
      </Text>
      <Text
        style={{
          flex: 1,
          color: event.holidayId || event.type === 'omer' ? theme.colors.primary : theme.colors.text,
          fontSize: theme.font.md,
          fontWeight: '600',
          ...dir,
        }}
      >
        {title}
      </Text>
    </View>
  );

  const fast = event.fast;
  return (
    <View testID={`cal-event-${event.key}`} style={{ gap: 2 }}>
      {event.holidayId ? (
        <Link
          href={{ pathname: '/topic/[section]/[id]', params: { section: 'holidays', id: event.holidayId } }}
          asChild
        >
          <Pressable testID={`cal-link-${event.holidayId}`} accessibilityRole="link">
            {heading}
          </Pressable>
        </Link>
      ) : event.type === 'omer' ? (
        <Link href="/omer" asChild>
          <Pressable testID="cal-link-omer" accessibilityRole="link">
            {heading}
          </Pressable>
        </Link>
      ) : (
        heading
      )}
      {event.type === 'shabbat' && event.parsha ? (
        <Text testID="cal-parsha" style={muted}>
          {t('jcal.parsha', { name: he ? event.parsha.he : event.parsha.en })}
        </Text>
      ) : null}
      {fast ? (
        <Text testID="cal-fast-kind" style={muted}>
          {t(fast.kind === 'major' ? 'jcal.fastMajor' : 'jcal.fastMinor')}
        </Text>
      ) : null}
      {fast && showTimes && fast.start ? (
        <Text testID="cal-fast-start" style={muted}>
          {t(fast.startsPreviousEvening ? 'jcal.fastBeginsEve' : 'jcal.fastBegins', {
            time: formatTime(fast.start, timeZone, lang),
          })}
        </Text>
      ) : null}
      {fast && showTimes && fast.end ? (
        <Text testID="cal-fast-end" style={muted}>
          {t('jcal.fastEnds', { time: formatTime(fast.end, timeZone, lang) })}
        </Text>
      ) : null}
    </View>
  );
}

/** Everything on one day: the dates, each event (linked to the guide), and the times. */
export function DaySheet({ day, lang, timeZone, showTimes, testID }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const civil = new Intl.DateTimeFormat(he ? 'he-IL' : 'en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(day.year, day.month - 1, day.day, 12)));

  return (
    <View
      testID={testID ?? 'cal-day-sheet'}
      style={{
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.md,
        padding: theme.spacing.md,
        gap: theme.spacing.sm,
      }}
    >
      <View style={{ gap: 2 }}>
        <Text
          accessibilityRole="header"
          style={{ color: theme.colors.text, fontSize: theme.font.md, fontWeight: '700', ...dir }}
        >
          {civil}
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, ...dir }}>
          {he ? day.hebrew.he : day.hebrew.en}
        </Text>
      </View>
      {day.events.length === 0 && day.times.length === 0 ? (
        <Text testID="cal-day-empty" style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, ...dir }}>
          {t('jcal.nothing')}
        </Text>
      ) : null}
      {day.events.map((e) => (
        <EventRow key={`${e.type}-${e.key}`} event={e} lang={lang} timeZone={timeZone} showTimes={showTimes} />
      ))}
      {showTimes
        ? day.times.map((tm) => (
            <Text
              key={tm.kind}
              testID={`cal-time-${tm.kind}`}
              style={{ color: theme.colors.text, fontSize: theme.font.sm, fontWeight: '600', ...dir }}
            >
              {t(tm.kind === 'candles' ? 'jcal.candles' : 'jcal.havdalah', {
                time: formatTime(tm.at, timeZone, lang),
              })}
            </Text>
          ))
        : null}
    </View>
  );
}
