import type { Loc } from '../calendar';
import { defaultPrefs, planNotifications, type NotificationPrefs } from '../notifications';
import { getRestWindows } from '../shabbat';
import { buildWeeklyRecap, isRecapDay, recapWeek } from '../weeklyRecap';

// Friday 2026-10-02 (a Sunday-start week: 2026-09-27 .. 2026-10-02).
const FRIDAY = '2026-10-02';
const streak = { current: 4, best: 9, graceUsedWeek: null as string | null };

const done = (...keys: string[]) => Object.fromEntries(keys.map((k) => [k, true as const]));

describe('recapWeek / isRecapDay', () => {
  it('runs Sunday to Friday', () => {
    expect(recapWeek(FRIDAY)).toEqual({ start: '2026-09-27', end: '2026-10-02' });
    expect(recapWeek('2026-09-27')).toEqual({ start: '2026-09-27', end: '2026-10-02' });
    // Saturday still belongs to the week that just ended.
    expect(recapWeek('2026-10-03')).toEqual({ start: '2026-09-27', end: '2026-10-02' });
  });
  it('is true only on Friday', () => {
    expect(isRecapDay(FRIDAY)).toBe(true);
    expect(isRecapDay('2026-10-01')).toBe(false);
  });
});

describe('buildWeeklyRecap', () => {
  it('counts this week by kind, with XP and active days', () => {
    const r = buildWeeklyRecap({
      today: FRIDAY,
      streak,
      done: done(
        '2026-09-27|mitzvahRead|m1',
        '2026-09-28|mitzvahRead|m2',
        '2026-09-28|learningChunk|torah:0:0',
        '2026-09-29|kavanahLesson|l1',
        '2026-10-01|prayerMarked|shacharit',
        '2026-10-01|prayerMarked|mincha',
      ),
    });
    expect(r.counts).toEqual({ mitzvot: 2, chunks: 1, lessons: 1, prayers: 2 });
    expect(r.xp).toBe(5 + 5 + 10 + 20 + 10 + 10);
    expect(r.activeDays).toBe(4);
    expect(r.message).toBe('steady');
    expect(r.streak).toBe(4);
    expect(r.bestStreak).toBe(9);
  });

  it('ignores other weeks, future days and rest-window ids', () => {
    const r = buildWeeklyRecap({
      today: '2026-10-01',
      streak,
      done: done(
        '2026-09-26|mitzvahRead|old',
        '2026-10-02|mitzvahRead|future',
        '2026-10-03|prayerMarked|shacharit',
        '2026-09-30|shabbatKept|',
        '2026-09-30|mitzvahRead|ok',
      ),
    });
    expect(r.counts.mitzvot).toBe(1);
    expect(r.counts.prayers).toBe(0);
    expect(r.activeDays).toBe(1);
    expect(r.message).toBe('gentle');
  });

  it('counts a streak milestone bonus in XP', () => {
    const r = buildWeeklyRecap({ today: FRIDAY, streak, done: done('2026-09-30|streakMilestone|7') });
    expect(r.xp).toBe(50);
  });

  it('an empty week is a gentle, encouraging "fresh" message with nothing counted', () => {
    const r = buildWeeklyRecap({ today: FRIDAY, streak: { current: 0, best: 0, graceUsedWeek: null }, done: {} });
    expect(r.counts).toEqual({ mitzvot: 0, chunks: 0, lessons: 0, prayers: 0 });
    expect(r.xp).toBe(0);
    expect(r.activeDays).toBe(0);
    expect(r.message).toBe('fresh');
  });

  it('shows the grace day only for this week', () => {
    const base = { today: FRIDAY, done: {} };
    expect(buildWeeklyRecap({ ...base, streak: { ...streak, graceUsedWeek: '2026-09-27' } }).graceUsed).toBe(true);
    expect(buildWeeklyRecap({ ...base, streak: { ...streak, graceUsedWeek: '2026-09-20' } }).graceUsed).toBe(false);
  });

  it('a strong week is five or more active days', () => {
    const r = buildWeeklyRecap({
      today: FRIDAY,
      streak,
      done: done(...['27', '28', '29', '30'].map((d) => `2026-09-${d}|mitzvahRead|x`), '2026-10-01|mitzvahRead|x'),
    });
    expect(r.message).toBe('strong');
  });
});

describe('recap reminder timing', () => {
  const only: NotificationPrefs = {
    reminders: defaultPrefs().reminders.filter((r) => r.kind === 'preShabbat'),
    quietHours: null,
  };
  const OPTS = { candleLightingMinutes: 18, havdalahMinutes: 0 };
  const places: Loc[] = [
    { latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York', israel: false, name: 'New York' },
    { latitude: 31.778, longitude: 35.235, timeZone: 'Asia/Jerusalem', israel: true, name: 'Jerusalem' },
    { latitude: -33.8688, longitude: 151.2093, timeZone: 'Australia/Sydney', israel: false, name: 'Sydney' },
  ];

  it.each(places)('fires 3 hours before candle lighting on the Friday in $name', (loc) => {
    // Sunday 2026-11-01 (regular Shabbatot only; DST changes near this date in some zones).
    const from = new Date('2026-11-01T12:00:00Z');
    const plan = planNotifications(only, from, 7, loc, OPTS);
    const [w] = getRestWindows(from, new Date('2026-11-09T00:00:00Z'), loc, OPTS);
    expect(plan).toHaveLength(1);
    expect(plan[0].fireAt).toEqual(new Date(w.start.getTime() - 180 * 60_000));
    expect(plan[0].titleKey).toBe('notifications.preShabbatRule');
    // Local weekday of the fire time is Friday.
    const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: loc.timeZone }).format(plan[0].fireAt);
    expect(weekday).toBe('Friday');
  });

  it('never fires inside a rest window', () => {
    // 3 hours before candle lighting would land in Thursday night Yom Tov if it were earlier: check the plan is clear.
    const from = new Date('2026-09-20T12:00:00Z');
    const loc = places[1];
    const plan = planNotifications(only, from, 30, loc, OPTS);
    const windows = getRestWindows(from, new Date('2026-10-25T00:00:00Z'), loc, OPTS);
    for (const n of plan) {
      expect(windows.some((w) => w.start <= n.fireAt && n.fireAt < w.end)).toBe(false);
    }
  });
});
