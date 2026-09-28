// Notification planner: turns the user's reminder schedule into concrete fire times.
// Never fires during Shabbat / Yom Tov (candle lighting -> havdalah) or quiet hours.
// Pure TypeScript: no React or expo imports.
import { getZmanim, Loc, ZmanKey } from './calendar';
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
  | 'omer'
  | 'custom';

/**
 * When a reminder fires. For `preShabbat` a `zman` time is relative to candle lighting
 * (the start of the rest window) and its `zman` key is ignored; a `clock` time fires at
 * that time on the erev day.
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
};

const MIN_MS = 60 * 1000;
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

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
        // 60 minutes before candle lighting; the zman key is ignored for preShabbat.
        at: { type: 'zman', zman: 'sunset', offsetMinutes: -60 },
        // The string explains that opening the app on Shabbat / Yom Tov loses the streak.
        titleKey: 'notifications.preShabbatRule',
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

function dayOf(date: Date, timeZone: string): Day {
  const { y, m, d } = wallParts(date, timeZone);
  return { y, m, d };
}

function addDays(day: Day, n: number): Day {
  const t = new Date(Date.UTC(day.y, day.m - 1, day.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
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
function zonedTime(day: Day, h: number, min: number, timeZone: string): Date {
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

function inQuietHours(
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

function preShabbatFire(reminder: Reminder, window: RestWindow, loc: Loc): Date | null {
  const erev = dayOf(window.start, loc.timeZone);
  if (!reminder.days.includes(weekday(erev))) return null;
  if (reminder.at.type === 'clock') return fireOnDay(reminder, erev, loc);
  return new Date(window.start.getTime() + reminder.at.offsetMinutes * MIN_MS);
}

/**
 * Concrete notifications for the `days` civil days (in `loc.timeZone`) starting with the
 * day containing `from`, at or after `from`, sorted by time. Anything inside a Shabbat /
 * Yom Tov window or quiet hours is dropped. `preShabbat` fires once per rest window.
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
  const windows = getRestWindows(from, until, loc, restOpts);
  const out: PlannedNotification[] = [];

  const push = (reminder: Reminder, fireAt: Date | null) => {
    if (!fireAt || fireAt < from || fireAt >= until) return;
    if (inRest(fireAt, windows) || inQuietHours(fireAt, prefs.quietHours, tz)) return;
    out.push({
      reminderId: reminder.id,
      fireAt,
      kind: reminder.kind,
      ...(reminder.titleKey ? { titleKey: reminder.titleKey } : {}),
    });
  };

  for (const reminder of prefs.reminders) {
    if (!reminder.enabled) continue;
    if (reminder.kind === 'preShabbat') {
      for (const w of windows) push(reminder, preShabbatFire(reminder, w, loc));
      continue;
    }
    for (let i = 0; i < days; i++) {
      const day = addDays(firstDay, i);
      if (!reminder.days.includes(weekday(day))) continue;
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
