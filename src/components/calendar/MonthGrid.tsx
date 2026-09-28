import { Pressable, Text, View } from 'react-native';

import type { Lang } from '../../lib/calendar';
import type { CalendarDay, MonthGrid as Grid } from '../../lib/jewishCalendar';
import { useTheme } from '../../theme/ThemeProvider';
import { dayMarks, MARK_GLYPHS, markColor } from './marks';

type Props = {
  grid: Grid;
  lang: Lang;
  /** The civil day (YYYY-MM-DD) whose Hebrew date is in effect now. */
  today: string;
  selected: string | null;
  onSelect: (date: string) => void;
};

const MAX_MARKS = 4;

function weekdayNames(lang: Lang): string[] {
  const fmt = new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  });
  // 2023-01-01 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(Date.UTC(2023, 0, 1 + i, 12))));
}

function label(day: CalendarDay, lang: Lang): string {
  const civil = new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(Date.UTC(day.year, day.month - 1, day.day, 12)));
  const events = day.events.filter((e) => e.type !== 'omer').map((e) => (lang === 'he' ? e.he : e.en));
  return [civil, lang === 'he' ? day.hebrew.he : day.hebrew.en, ...events].join(', ');
}

/**
 * The month as a Sunday-first grid. Rows are laid out with `flexDirection: 'row'`, so the
 * grid mirrors by itself when the app is in right-to-left mode (Sunday on the right).
 */
export function MonthGrid({ grid, lang, today, selected, onSelect }: Props) {
  const { theme } = useTheme();
  const hebrewFirst = grid.mode === 'hebrew';
  const names = weekdayNames(lang);

  return (
    <View testID="cal-grid" style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row' }}>
        {names.map((name, i) => (
          <Text
            key={i}
            style={{
              flex: 1,
              textAlign: 'center',
              color: theme.colors.textMuted,
              fontSize: theme.font.sm,
              fontWeight: '600',
            }}
          >
            {name}
          </Text>
        ))}
      </View>
      {grid.weeks.map((week, w) => (
        <View key={w} style={{ flexDirection: 'row', gap: 2 }}>
          {week.map((day) => {
            const isToday = day.date === today;
            const isSelected = day.date === selected;
            const marks = dayMarks(day.events);
            const civilText = String(day.day);
            const hebrewText = lang === 'he' ? day.hebrew.dayHe : String(day.hebrew.day);
            return (
              <Pressable
                key={day.date}
                testID={`cal-day-${day.date}`}
                accessibilityRole="button"
                accessibilityLabel={label(day, lang)}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelect(day.date)}
                style={{
                  flex: 1,
                  minHeight: 58,
                  alignItems: 'center',
                  paddingVertical: theme.spacing.xs,
                  borderRadius: theme.radius.sm,
                  borderWidth: isSelected || isToday ? 2 : 1,
                  borderColor: isSelected
                    ? theme.colors.primary
                    : isToday
                      ? theme.colors.accent
                      : theme.colors.border,
                  backgroundColor: isToday ? theme.colors.surfaceAlt : theme.colors.surface,
                  opacity: day.inMonth ? 1 : 0.45,
                }}
              >
                <Text
                  style={{
                    color: theme.colors.text,
                    fontSize: theme.font.md,
                    fontWeight: isToday ? '700' : '500',
                  }}
                >
                  {hebrewFirst ? hebrewText : civilText}
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  {hebrewFirst ? civilText : hebrewText}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
                  {marks.slice(0, MAX_MARKS).map((k) => (
                    <Text
                      key={k}
                      testID={`cal-mark-${day.date}-${k}`}
                      style={{ color: markColor(theme, k), fontSize: 11, lineHeight: 13 }}
                    >
                      {MARK_GLYPHS[k]}
                    </Text>
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
