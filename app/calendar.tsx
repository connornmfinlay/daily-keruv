import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { DaySheet } from '../src/components/calendar/DaySheet';
import { LEGEND_MARKS, MARK_GLYPHS, markColor } from '../src/components/calendar/marks';
import { MonthGrid } from '../src/components/calendar/MonthGrid';
import { Button, Segmented } from '../src/components/FormControls';
import type { Loc } from '../src/lib/calendar';
import {
  agenda,
  currentCalendarDay,
  monthContaining,
  monthGrid,
  shiftMonth,
  type CalendarMode,
} from '../src/lib/jewishCalendar';
import { personalCalendarHook } from '../src/lib/personalDates';
import { usePersonalDates } from '../src/state/personalDates';
import { useSettings } from '../src/state/settings';
import { useTheme } from '../src/theme/ThemeProvider';

const AGENDA_DAYS = 60;

type ViewMode = 'month' | 'agenda';

/** The current time, refreshed every minute so the "today" marker moves at sunset. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/**
 * The Jewish calendar: a month grid (civil or Hebrew months) with the Hebrew and civil dates
 * together, and an agenda of the next 60 days. Everything is calculated on-device.
 */
export default function CalendarScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const location = useSettings((s) => s.location);
  const candleLightingMinutes = useSettings((s) => s.candleLightingMinutes);
  const havdalahMinutes = useSettings((s) => s.havdalahMinutes);
  const now = useNow();
  const savedDates = usePersonalDates((s) => s.entries);

  const timeZone = location?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  // Dates need no location, only Israel vs. diaspora; without a saved location the times are
  // hidden (the coordinates below are never shown).
  const loc: Loc = useMemo(
    () =>
      location ?? {
        latitude: 31.778,
        longitude: 35.235,
        timeZone,
        israel: false,
        name: '',
      },
    [location, timeZone],
  );
  const today = currentCalendarDay(now, loc);

  const [view, setView] = useState<ViewMode>('month');
  const [mode, setMode] = useState<CalendarMode>('civil');
  const [cursor, setCursor] = useState(() => monthContaining(today, 'civil'));
  const [selected, setSelected] = useState<string>(today);

  const opts = useMemo(
    // Saved dates (yahrzeits, birthdays) are read from this device and shown only here.
    () => ({ loc, candleLightingMinutes, havdalahMinutes, mode, personal: personalCalendarHook(savedDates) }),
    [loc, candleLightingMinutes, havdalahMinutes, mode, savedDates],
  );
  const grid = useMemo(() => monthGrid(cursor.year, cursor.month, opts), [cursor, opts]);
  const list = useMemo(
    () => (view === 'agenda' ? agenda(today, AGENDA_DAYS, opts) : []),
    [view, today, opts],
  );
  const selectedDay = grid.weeks.flat().find((d) => d.date === selected) ?? null;

  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const muted = { color: theme.colors.textMuted, fontSize: theme.font.sm, ...dir };

  const changeMode = (next: CalendarMode) => {
    setMode(next);
    setCursor(monthContaining(selected, next));
  };
  const step = (delta: number) => setCursor((c) => shiftMonth(mode, c.year, c.month, delta));
  const goToday = () => {
    setCursor(monthContaining(today, mode));
    setSelected(today);
  };

  return (
    <ScrollView
      testID="calendar-screen"
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
    >
      <Segmented<ViewMode>
        testID="cal-view"
        value={view}
        onChange={setView}
        options={[
          { value: 'month', label: t('jcal.month') },
          { value: 'agenda', label: t('jcal.agenda') },
        ]}
      />

      {!location ? (
        <Text testID="cal-need-location" style={muted}>
          {t('jcal.needLocation')}
        </Text>
      ) : null}

      {view === 'month' ? (
        <>
          <Segmented<CalendarMode>
            testID="cal-mode"
            value={mode}
            onChange={changeMode}
            options={[
              { value: 'civil', label: t('jcal.civil') },
              { value: 'hebrew', label: t('jcal.hebrew') },
            ]}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            <Pressable
              testID="cal-prev"
              accessibilityRole="button"
              accessibilityLabel={t('jcal.prev')}
              onPress={() => step(-1)}
              style={{ padding: theme.spacing.sm }}
            >
              <Text style={{ color: theme.colors.primary, fontSize: theme.font.xl }}>{he ? '›' : '‹'}</Text>
            </Pressable>
            <Text
              testID="cal-title"
              accessibilityRole="header"
              style={{
                flex: 1,
                textAlign: 'center',
                color: theme.colors.text,
                fontSize: theme.font.lg,
                fontWeight: '700',
              }}
            >
              {he ? grid.title.he : grid.title.en}
            </Text>
            <Pressable
              testID="cal-next"
              accessibilityRole="button"
              accessibilityLabel={t('jcal.next')}
              onPress={() => step(1)}
              style={{ padding: theme.spacing.sm }}
            >
              <Text style={{ color: theme.colors.primary, fontSize: theme.font.xl }}>{he ? '‹' : '›'}</Text>
            </Pressable>
          </View>
          <Button testID="cal-today" label={t('jcal.today')} onPress={goToday} />
          <MonthGrid grid={grid} lang={lang} today={today} selected={selected} onSelect={setSelected} />
          {selectedDay ? (
            <DaySheet day={selectedDay} lang={lang} timeZone={timeZone} showTimes={location !== null} />
          ) : (
            <Text testID="cal-pick" style={muted}>
              {t('jcal.pick')}
            </Text>
          )}
          <View testID="cal-legend" style={{ gap: theme.spacing.xs }}>
            <Text style={{ ...muted, fontWeight: '700' }}>{t('jcal.legend')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md }}>
              {LEGEND_MARKS.map((k) => (
                <Text key={k} style={muted}>
                  <Text style={{ color: markColor(theme, k) }}>{MARK_GLYPHS[k]}</Text> {t(`jcal.mark.${k}`)}
                </Text>
              ))}
            </View>
          </View>
        </>
      ) : (
        <View testID="cal-agenda" style={{ gap: theme.spacing.sm }}>
          <Text style={muted}>{t('jcal.agendaIntro', { count: AGENDA_DAYS })}</Text>
          {list.length === 0 ? <Text style={muted}>{t('jcal.agendaEmpty')}</Text> : null}
          {list.map((day) => (
            <DaySheet
              key={day.date}
              testID={`cal-agenda-${day.date}`}
              day={day}
              lang={lang}
              timeZone={timeZone}
              showTimes={location !== null}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}
