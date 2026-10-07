// Notification planner: turns the user's reminder schedule into concrete fire times.
// Never fires during Shabbat / Yom Tov (candle lighting -> havdalah) or quiet hours.
// Pure TypeScript: no React or expo imports.
import { getZmanim, Loc, ZmanKey } from './calendar';
import {
  chanukahNightsBetween,
  CivilDay,
  fastDaysBetween,
  FastDay,
  holidayPrepDays,
  MAX_PREP_SHIFT_DAYS,
  prepHorizonDays,
  shiftDay,
} from './holidayDates';
import { omerCountOnEvening } from './omer';
import { getRestWindows, RestOpts, RestWindow } from './shabbat';

export type ReminderKind =
  | 'shacharit'
  | 'mincha'
  | 'maariv'
  | 'dailyLearning'
  | 'kavanah'
  | 'mitzvah'
  | 'preShabbat'
  | 'havdalah'
  | 'omer'
  | 'holidayPrep'
  | 'fastEve'
  | 'fastDay'
  | 'chanukah'
  | 'yahrzeit'
  | 'birthday'
  | 'anniversary'
  | 'private'
  | 'custom';

/**
 * When a reminder fires. For `preShabbat` a `zman` time is relative to candle lighting
 * (the start of the rest window) and its `zman` key is ignored; a `clock` time fires at
 * that time on the erev day. For `havdalah` it is minutes after the rest window ends.
 */
export type ReminderTime =
  | { type: 'clock'; hhmm: string }
  | { type: 'zman'; zman: ZmanKey; offsetMinutes: number };

export type Reminder = {
  id: string;
  kind: ReminderKind;
  enabled: boolean;
  /** Weekdays it fires on, 0 = Sunday .. 6 = Saturday (for preShabbat: the erev day). */
  days: number[];
  at: ReminderTime;
  titleKey?: string;
  /** Fires only on these civil dates ('YYYY-MM-DD'); used by the private `private` kind. */
  onDates?: string[];
};

export type NotificationPrefs = {
  reminders: Reminder[];
  quietHours: { start: string; end: string } | null;
};

export type PlannedNotification = {
  reminderId: string;
  fireAt: Date;
  kind: ReminderKind;
  titleKey?: string;
  /** Values for the string: `holidayId` (planner) and, for fasts and Chanukah, times or counts. */
  params?: Record<string, string | number>;
};

const MIN_MS = 60 * 1000;
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
/** Default `preShabbat` (weekly recap) time: minutes relative to candle lighting. */
export const PRE_SHABBAT_OFFSET_MIN = -180;

export function defaultPrefs(): NotificationPrefs {
  return {
    reminders: [
      {
        id: 'shacharit',
        kind: 'shacharit',
        enabled: true,
        days: ALL_DAYS,
        at: { type: 'zman', zman: 'sunrise', offsetMinutes: 30 },
        titleKey: 'notifications.shacharit',
      },
      {
        id: 'mincha',
        kind: 'mincha',
        enabled: true,
        days: ALL_DAYS,
        at: { type: 'zman', zman: 'sunset', offsetMinutes: -30 },
        titleKey: 'notifications.mincha',
      },
      {
        id: 'maariv',
        kind: 'maariv',
        enabled: true,
        days: ALL_DAYS,
        at: { type: 'zman', zman: 'tzeit', offsetMinutes: 10 },
        titleKey: 'notifications.maariv',
      },
      {
        id: 'dailyLearning',
        kind: 'dailyLearning',
        enabled: true,
        days: ALL_DAYS,
        at: { type: 'clock', hhmm: '20:00' },
        titleKey: 'notifications.dailyLearning',
      },
      {
        id: 'preShabbat',
        kind: 'preShabbat',
        enabled: true,
        days: ALL_DAYS,
        // The weekly recap reminder: 3 hours before candle lighting (the zman key is ignored).
        at: { type: 'zman', zman: 'sunset', offsetMinutes: PRE_SHABBAT_OFFSET_MIN },
        // Invites a look at the recap and explains that opening the app on Shabbat / Yom Tov loses the streak.
        titleKey: 'notifications.preShabbatRule',
      },
      {
        id: 'havdalah',
        kind: 'havdalah',
        enabled: true,
        days: ALL_DAYS,
        // When Shabbat or Yom Tov ends: Maariv first, then Havdalah (the zman key is ignored).
        at: { type: 'zman', zman: 'tzeit', offsetMinutes: 0 },
        titleKey: 'havdalah.shabbat',
      },
      {
        id: 'omer',
        kind: 'omer',
        enabled: true,
        days: ALL_DAYS,
        // Only fires on the 49 nights of the Omer, and never when tzeit is in Shabbat / Yom Tov.
        at: { type: 'zman', zman: 'tzeit', offsetMinutes: 30 },
        titleKey: 'omer.notification',
      },
      {
        id: 'holidayPrep',
        kind: 'holidayPrep',
        enabled: true,
        days: ALL_DAYS,
        // Fires on the day `leadDays` (from holidays.json) before each holiday.
        at: { type: 'clock', hhmm: '09:00' },
        titleKey: 'holidayReminders.prep',
      },
      {
        id: 'fastEve',
        kind: 'fastEve',
        enabled: true,
        days: ALL_DAYS,
        // The day before a fast, in time for a good meal.
        at: { type: 'zman', zman: 'sunset', offsetMinutes: -120 },
        titleKey: 'holidayReminders.fastEveMinor',
      },
      {
        id: 'fastDay',
        kind: 'fastDay',
        enabled: true,
        days: ALL_DAYS,
        // Just before a minor fast begins at dawn; dropped when the day is Yom Tov.
        at: { type: 'zman', zman: 'alotHaShachar', offsetMinutes: -20 },
        titleKey: 'holidayReminders.fastDayMinor',
      },
      {
        id: 'chanukah',
        kind: 'chanukah',
        enabled: true,
        days: ALL_DAYS,
        // Each of the eight evenings; on Friday it moves to before candle lighting.
        at: { type: 'zman', zman: 'tzeit', offsetMinutes: 0 },
        titleKey: 'holidayReminders.chanukah',
      },
    ],
    quietHours: null,
  };
}

type Day = { y: number; m: number; d: number }; // m is 1-based

function wallParts(date: Date, timeZone: string) {
  const list = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => Number(list.find((p) => p.type === type)?.value);
  return {
    y: get('year'),
    m: get('month'),
    d: get('day'),
    h: get('hour'),
    min: get('minute'),
    s: get('second'),
  };
}

export function dayOf(date: Date, timeZone: string): Day {
  const { y, m, d } = wallParts(date, timeZone);
  return { y, m, d };
}

function addDays(day: Day, n: number): Day {
  const t = new Date(Date.UTC(day.y, day.m - 1, day.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

function isoOf(day: Day): string {
  return `${day.y}-${String(day.m).padStart(2, '0')}-${String(day.d).padStart(2, '0')}`;
}

function weekday(day: Day): number {
  return new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay();
}

/** Offset of `timeZone` from UTC at `date`, in ms (positive east of Greenwich). */
function offsetMs(date: Date, timeZone: string): number {
  const p = wallParts(date, timeZone);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** The instant a wall clock in `timeZone` shows `h:mm` on `day`. */
export function zonedTime(day: Day, h: number, min: number, timeZone: string): Date {
  const guess = Date.UTC(day.y, day.m - 1, day.d, h, min);
  const first = guess - offsetMs(new Date(guess), timeZone);
  return new Date(guess - offsetMs(new Date(first), timeZone));
}

/** Minutes after midnight for 'HH:MM', or null if malformed. */
function parseHhmm(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

export function inQuietHours(
  date: Date,
  quiet: NotificationPrefs['quietHours'],
  timeZone: string,
): boolean {
  if (!quiet) return false;
  const start = parseHhmm(quiet.start);
  const end = parseHhmm(quiet.end);
  if (start === null || end === null || start === end) return false;
  const p = wallParts(date, timeZone);
  const now = p.h * 60 + p.min;
  // start > end is an overnight range, e.g. 22:00-07:00.
  return start < end ? now >= start && now < end : now >= start || now < end;
}

/** 'HH:MM' (24-hour) on the wall clock of `timeZone`. */
function clockText(date: Date, timeZone: string): string {
  const p = wallParts(date, timeZone);
  return `${String(p.h).padStart(2, '0')}:${String(p.min).padStart(2, '0')}`;
}

const dayNum = (d: CivilDay) => d.y * 10000 + d.m * 100 + d.d;

function inRest(date: Date, windows: RestWindow[]): boolean {
  return windows.some((w) => w.start <= date && date < w.end);
}

function fireOnDay(reminder: Reminder, day: Day, loc: Loc): Date | null {
  if (reminder.at.type === 'clock') {
    const mins = parseHhmm(reminder.at.hhmm);
    if (mins === null) return null;
    return zonedTime(day, Math.floor(mins / 60), mins % 60, loc.timeZone);
  }
  const noon = zonedTime(day, 12, 0, loc.timeZone);
  const zman = getZmanim(noon, loc)[reminder.at.zman];
  if (!zman) return null;
  return new Date(zman.getTime() + reminder.at.offsetMinutes * MIN_MS);
}

function zmanOn(day: CivilDay, key: ZmanKey, loc: Loc): Date | null {
  return getZmanim(zonedTime(day, 12, 0, loc.timeZone), loc)[key];
}

function preShabbatFire(reminder: Reminder, window: RestWindow, loc: Loc): Date | null {
  const erev = dayOf(window.start, loc.timeZone);
  if (!reminder.days.includes(weekday(erev))) return null;
  if (reminder.at.type === 'clock') return fireOnDay(reminder, erev, loc);
  return new Date(window.start.getTime() + reminder.at.offsetMinutes * MIN_MS);
}

/**
 * How a rest window ends, for the Havdalah reminder: Havdalah is said in Maariv and then over a
 * cup (SA OC 294:1, 296:1). After Shabbat with wine, spices and a flame; after Yom Tov with wine
 * only (491:1); after Yom Kippur with wine and a flame, no spices (624:3-4, and on Shabbat
 * practice varies: Mishnah Berurah 624:5). When Tisha B'Av begins as Shabbat ends, only the flame
 * that night and the cup after the fast (556:1).
 */
function havdalahKey(window: RestWindow, loc: Loc): string {
  const last = dayOf(window.end, loc.timeZone);
  const fastOn = (d: CivilDay) => fastDaysBetween(d, d, loc.israel).map((f) => f.id);
  const shabbat = weekday(last) === 6;
  if (fastOn(last).includes('yom-kippur')) return shabbat ? 'havdalah.yomKippurShabbat' : 'havdalah.yomKippur';
  if (shabbat && fastOn(shiftDay(last, 1)).includes('tisha-bav')) return 'havdalah.tishaBav';
  return shabbat ? 'havdalah.shabbat' : 'havdalah.yomTov';
}

/** Minutes after the rest window ends that the Havdalah reminder fires (never before it ends). */
const havdalahDelay = (reminder: Reminder) => (reminder.at.type === 'zman' ? Math.max(0, reminder.at.offsetMinutes) : 0);

/**
 * Concrete notifications for the `days` civil days (in `loc.timeZone`) starting with the
 * day containing `from`, at or after `from`, sorted by time. Anything inside a Shabbat /
 * Yom Tov window or quiet hours is dropped. `preShabbat` fires once per rest window.
 * `holidayPrep` reminders look further ahead than `days` (the longest lead time in
 * `holidays.json`) so long-lead ones such as the lulav are not missed.
 */
export function planNotifications(
  prefs: NotificationPrefs,
  from: Date,
  days: number,
  loc: Loc,
  restOpts: RestOpts,
): PlannedNotification[] {
  if (days <= 0) return [];
  const tz = loc.timeZone;
  const firstDay = dayOf(from, tz);
  const until = zonedTime(addDays(firstDay, days), 0, 0, tz);
  // Only `holidayPrep` looks beyond `days`; every other kind keeps the caller's horizon.
  const prepDays = Math.max(days, prepHorizonDays());
  const prepUntil = zonedTime(addDays(firstDay, prepDays), 0, 0, tz);
  const windows = getRestWindows(from, prepUntil, loc, restOpts);
  const out: PlannedNotification[] = [];

  const push = (
    reminder: Reminder,
    fireAt: Date | null,
    extra: Pick<PlannedNotification, 'titleKey' | 'params'> = {},
  ) => {
    const limit = reminder.kind === 'holidayPrep' ? prepUntil : until;
    if (!fireAt || fireAt < from || fireAt >= limit) return;
    if (inRest(fireAt, windows) || inQuietHours(fireAt, prefs.quietHours, tz)) return;
    out.push({
      reminderId: reminder.id,
      fireAt,
      kind: reminder.kind,
      ...(extra.titleKey ?? reminder.titleKey
        ? { titleKey: extra.titleKey ?? reminder.titleKey }
        : {}),
      ...(extra.params ? { params: extra.params } : {}),
    });
  };

  const lastDay = addDays(firstDay, days - 1);
  const lastPrepDay = addDays(firstDay, prepDays - 1);
  const inPrepPlan = (d: CivilDay) =>
    dayNum(d) >= dayNum(firstDay) && dayNum(d) <= dayNum(lastPrepDay);

  /** Start of the fast: dawn for minor fasts, sunset (or candle lighting) the evening before. */
  const fastBegins = (fast: FastDay): Date | null => {
    if (!fast.major) return zmanOn(fast.day, 'alotHaShachar', loc);
    const eve = shiftDay(fast.day, -1);
    const sunset = zmanOn(eve, 'sunset', loc);
    const candles = windows.find((w) => dayNum(dayOf(w.start, tz)) === dayNum(eve));
    if (candles && (!sunset || candles.start < sunset)) return candles.start;
    return sunset;
  };

  const pushFast = (reminder: Reminder, fast: FastDay, fireDay: CivilDay, keys: [string, string]) => {
    const begins = fastBegins(fast);
    const ends = zmanOn(fast.day, 'tzeit', loc);
    if (!begins || !ends) return;
    push(reminder, fireOnDay(reminder, fireDay, loc), {
      titleKey: fast.major ? keys[1] : keys[0],
      params: {
        holidayId: fast.id,
        begins: clockText(begins, tz),
        ends: clockText(ends, tz),
      },
    });
  };

  for (const reminder of prefs.reminders) {
    if (!reminder.enabled) continue;
    if (reminder.kind === 'preShabbat') {
      for (const w of windows) {
        // The same warning on the eve of Yom Tov, worded for the holiday.
        push(reminder, preShabbatFire(reminder, w, loc), {
          ...(w.kind === 'yomtov' ? { titleKey: 'holidayReminders.preYomTovRule' } : {}),
        });
      }
      continue;
    }
    if (reminder.kind === 'havdalah') {
      const delay = havdalahDelay(reminder) * MIN_MS;
      for (const w of windows) {
        push(reminder, new Date(w.end.getTime() + delay), { titleKey: havdalahKey(w, loc) });
      }
      // Tisha B'Av after Shabbat: the Havdalah over the cup waits for the end of the fast.
      for (const fast of fastDaysBetween(firstDay, lastDay, loc.israel)) {
        if (fast.id !== 'tisha-bav' || weekday(fast.day) !== 0) continue;
        const ends = zmanOn(fast.day, 'tzeit', loc);
        if (ends) push(reminder, new Date(ends.getTime() + delay), { titleKey: 'havdalah.afterTishaBav' });
      }
      continue;
    }
    if (reminder.kind === 'holidayPrep') {
      for (const prep of holidayPrepDays(from, tz, loc.israel)) {
        // A reminder that would fall on Shabbat or Yom Tov moves to the day before instead.
        let early = 0;
        let day = shiftDay(prep.start, -prep.leadDays);
        let fireAt = fireOnDay(reminder, day, loc);
        while (fireAt && inRest(fireAt, windows) && early < MAX_PREP_SHIFT_DAYS) {
          early++;
          day = shiftDay(day, -1);
          fireAt = fireOnDay(reminder, day, loc);
        }
        if (!inPrepPlan(day)) continue;
        const ahead = prep.leadDays + early;
        push(reminder, fireAt, {
          titleKey: ahead === 1 ? 'holidayReminders.prepTomorrow' : 'holidayReminders.prep',
          params: { holidayId: prep.holidayId, days: ahead },
        });
      }
      continue;
    }
    if (reminder.kind === 'fastEve') {
      for (const fast of fastDaysBetween(shiftDay(firstDay, 1), shiftDay(lastDay, 1), loc.israel)) {
        pushFast(reminder, fast, shiftDay(fast.day, -1), [
          'holidayReminders.fastEveMinor',
          'holidayReminders.fastEveMajor',
        ]);
      }
      continue;
    }
    if (reminder.kind === 'fastDay') {
      for (const fast of fastDaysBetween(firstDay, lastDay, loc.israel)) {
        pushFast(reminder, fast, fast.day, [
          'holidayReminders.fastDayMinor',
          'holidayReminders.fastDayMajor',
        ]);
      }
      continue;
    }
    if (reminder.kind === 'chanukah') {
      for (const { day, night } of chanukahNightsBetween(firstDay, lastDay, loc.israel)) {
        let fireAt = fireOnDay(reminder, day, loc);
        const rest = fireAt ? windows.find((w) => w.start <= fireAt! && fireAt! < w.end) : undefined;
        if (rest) {
          // Friday night's lights go before candle lighting; after Shabbat, at havdalah.
          fireAt =
            dayNum(dayOf(rest.start, tz)) === dayNum(day)
              ? new Date(rest.start.getTime() - 30 * MIN_MS)
              : rest.end;
        }
        push(reminder, fireAt, { params: { night } });
      }
      continue;
    }
    for (let i = 0; i < days; i++) {
      const day = addDays(firstDay, i);
      if (!reminder.days.includes(weekday(day))) continue;
      if (reminder.onDates && !reminder.onDates.includes(isoOf(day))) continue;
      // The Omer is counted at night, so it fires only on evenings that start a count.
      if (reminder.kind === 'omer' && !omerCountOnEvening(new Date(day.y, day.m - 1, day.d, 12))) {
        continue;
      }
      push(reminder, fireOnDay(reminder, day, loc));
    }
  }

  return out.sort(
    (a, b) =>
      a.fireAt.getTime() - b.fireAt.getTime() || a.reminderId.localeCompare(b.reminderId),
  );
}
