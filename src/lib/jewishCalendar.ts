// The Jewish calendar as a month grid and an agenda: Hebrew and civil dates together, with
// Shabbat, Yom Tov, fasts, Rosh Chodesh, the Omer and the minor days, calculated on-device
// with @hebcal/core for the user's location (Israel vs. diaspora). Pure TypeScript: no React.
import { flags, gematriya, HDate, HebrewCalendar, Locale } from '@hebcal/core';
import type { Event } from '@hebcal/core';

import { getZmanim, Loc } from './calendar';
import { holidayIdFor } from './holidays';
import { getRestWindows } from './shabbat';
import { civilDay } from './time';

export type CalendarMode = 'civil' | 'hebrew';

export type CalendarEventType =
  | 'shabbat'
  | 'yomtov'
  | 'cholhamoed'
  | 'fast'
  | 'chanukah'
  | 'purim'
  | 'roshchodesh'
  | 'omer'
  | 'minor'
  | 'personal';

/** Most important first: the order events are listed within a day. */
export const EVENT_TYPE_ORDER: CalendarEventType[] = [
  'yomtov',
  'fast',
  'cholhamoed',
  'shabbat',
  'chanukah',
  'purim',
  'roshchodesh',
  'minor',
  'personal',
  'omer',
];

export type FastInfo = {
  kind: 'major' | 'minor';
  /** Dawn (alot hashachar) for a minor fast; sunset the evening before for a major one. */
  start: Date | null;
  /** Nightfall (tzeit). */
  end: Date | null;
  /** True when `start` is on the previous evening (Yom Kippur, Tisha B'Av). */
  startsPreviousEvening: boolean;
};

export type CalendarEvent = {
  type: CalendarEventType;
  /** hebcal's own description (stable key); a caller-chosen key for personal events. */
  key: string;
  /** The `holidays.json` id to link to, when the guide has one. */
  holidayId: string | null;
  en: string;
  he: string;
  fast?: FastInfo;
  /** Shabbat only: the weekly portion, null when a holiday reading replaces it. */
  parsha?: { en: string; he: string } | null;
  /** Omer only: the day count 1..49. */
  omerDay?: number;
};

export type DayTimeKind = 'candles' | 'havdalah';

/** Candle lighting on the eve of Shabbat or Yom Tov and havdalah on its last day. */
export type DayTime = { kind: DayTimeKind; at: Date };

export type HebrewDateInfo = {
  day: number;
  /** English month name, e.g. "Tishrei" or "Adar I". */
  monthName: string;
  monthNameHe: string;
  year: number;
  en: string;
  he: string;
  /** The day of the month in Hebrew letters, e.g. "ט״ו". */
  dayHe: string;
};

export type CalendarDay = {
  /** Civil date, 'YYYY-MM-DD'. */
  date: string;
  year: number;
  /** 1..12 */
  month: number;
  day: number;
  /** 0 = Sunday. */
  weekday: number;
  /** False for the padding days that fill the first and last week of a month. */
  inMonth: boolean;
  hebrew: HebrewDateInfo;
  events: CalendarEvent[];
  times: DayTime[];
};

export type MonthGrid = {
  mode: CalendarMode;
  /** Civil year and month (1..12), or Hebrew year and hebcal month number. */
  year: number;
  month: number;
  title: { en: string; he: string };
  /** Weeks start on Sunday. */
  weeks: CalendarDay[][];
};

export type CalendarOpts = {
  loc: Loc;
  candleLightingMinutes: number;
  havdalahMinutes: number;
  /** civil (default) or Hebrew month; `year` and `month` are read in that calendar. */
  mode?: CalendarMode;
  /** Hook for the user's own dates (yahrzeits, birthdays): events for a civil 'YYYY-MM-DD'. */
  personal?: (date: string) => CalendarEvent[];
};

const HE_LOCALE = 'he-x-NoNikud';
const DAY_MS = 24 * 60 * 60 * 1000;

type Ymd = { y: number; m: number; d: number };

function addDays(day: Ymd, n: number): Ymd {
  const t = new Date(Date.UTC(day.y, day.m - 1, day.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

function iso({ y, m, d }: Ymd): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function parseIso(date: string): Ymd {
  const [y, m, d] = date.split('-').map(Number);
  return { y, m, d };
}

/** Device-local noon, the form hebcal reads. */
function localNoon({ y, m, d }: Ymd): Date {
  return new Date(y, m - 1, d, 12);
}

/** An instant inside the civil day (UTC noon), the form the zmanim code reads. */
function anchor({ y, m, d }: Ymd): Date {
  return new Date(Date.UTC(y, m - 1, d, 12));
}

function fromGreg(date: Date): Ymd {
  return { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() };
}

function hebrewInfo(day: Ymd): HebrewDateInfo {
  const hd = new HDate(localNoon(day));
  const monthName = hd.getMonthName();
  const monthNameHe = Locale.gettext(monthName, HE_LOCALE);
  return {
    day: hd.getDate(),
    monthName,
    monthNameHe,
    year: hd.getFullYear(),
    en: `${hd.getDate()} ${monthName} ${hd.getFullYear()}`,
    he: hd.renderGematriya(true),
    dayHe: gematriya(hd.getDate()),
  };
}

function stripPrefix(text: string, prefix: string): string {
  return text.startsWith(prefix) ? text.slice(prefix.length) : text;
}

const MINOR_DAYS = /^(Tu BiShvat|Lag BaOmer|Yom HaShoah|Yom HaZikaron|Yom HaAtzma|Yom Yerushalayim)/;

/** Our event for a hebcal event, or null for events the calendar leaves out (eves, etc.). */
function classify(e: Event): Omit<CalendarEvent, 'fast'> & { fastKind?: 'major' | 'minor' } | null {
  const desc = e.getDesc();
  const f = e.getFlags();
  const base = {
    key: desc,
    holidayId: holidayIdFor(desc),
    en: e.render('en'),
    he: e.render(HE_LOCALE),
  };
  // Chanukah's candle-lighting days carry the EREV flag, so they are matched first.
  if (/^Chanukah/.test(desc)) return { ...base, type: 'chanukah' };
  if (f & flags.OMER_COUNT) {
    return { ...base, type: 'omer', holidayId: null, omerDay: (e as unknown as { omer: number }).omer };
  }
  if (f & flags.ROSH_CHODESH) return { ...base, type: 'roshchodesh' };
  if (f & flags.EREV) return null;
  if (f & flags.MAJOR_FAST) return { ...base, type: 'fast', fastKind: 'major' };
  if (f & flags.MINOR_FAST) return { ...base, type: 'fast', fastKind: 'minor' };
  if (f & flags.CHAG) return { ...base, type: 'yomtov' };
  if (f & flags.CHOL_HAMOED) return { ...base, type: 'cholhamoed' };
  if (/^(Shushan )?Purim/.test(desc)) return { ...base, type: 'purim' };
  if (MINOR_DAYS.test(desc)) return { ...base, type: 'minor' };
  return null;
}

function fastInfo(day: Ymd, kind: 'major' | 'minor', loc: Loc): FastInfo {
  const today = getZmanim(anchor(day), loc);
  if (kind === 'minor') {
    return { kind, start: today.alotHaShachar, end: today.tzeit, startsPreviousEvening: false };
  }
  const eve = getZmanim(anchor(addDays(day, -1)), loc);
  return { kind, start: eve.sunset, end: today.tzeit, startsPreviousEvening: true };
}

function buildDays(first: Ymd, count: number, opts: CalendarOpts): Omit<CalendarDay, 'inMonth'>[] {
  const { loc } = opts;
  const last = addDays(first, count - 1);
  const raw = HebrewCalendar.calendar({
    start: new HDate(localNoon(first)),
    end: new HDate(localNoon(last)),
    il: loc.israel,
    noMinorFast: false,
    noModern: false,
    noSpecialShabbat: true,
    noRoshChodesh: false,
    sedrot: true,
    omer: true,
  });

  const byDay = new Map<string, CalendarEvent[]>();
  const parshaByDay = new Map<string, { en: string; he: string }>();
  const push = (key: string, event: CalendarEvent) => {
    const list = byDay.get(key) ?? [];
    list.push(event);
    byDay.set(key, list);
  };
  for (const e of raw) {
    const key = iso(fromGreg(e.getDate().greg()));
    if (e.getFlags() & flags.PARSHA_HASHAVUA) {
      parshaByDay.set(key, {
        en: stripPrefix(e.render('en'), 'Parashat '),
        he: stripPrefix(e.render(HE_LOCALE), 'פרשת '),
      });
      continue;
    }
    const c = classify(e);
    if (!c) continue;
    const { fastKind, ...event } = c;
    if (fastKind) {
      push(key, { ...event, fast: fastInfo(fromGreg(e.getDate().greg()), fastKind, loc) });
    } else {
      push(key, event);
    }
  }

  const times = new Map<string, DayTime[]>();
  const addTime = (at: Date, kind: DayTimeKind) => {
    const key = civilDay(at, loc.timeZone);
    const list = times.get(key) ?? [];
    list.push({ kind, at });
    times.set(key, list);
  };
  const windows = getRestWindows(anchor(first), anchor(last), loc, {
    candleLightingMinutes: opts.candleLightingMinutes,
    havdalahMinutes: opts.havdalahMinutes,
  });
  for (const w of windows) {
    addTime(w.start, 'candles');
    addTime(w.end, 'havdalah');
  }

  const days: Omit<CalendarDay, 'inMonth'>[] = [];
  for (let i = 0; i < count; i++) {
    const ymd = addDays(first, i);
    const date = iso(ymd);
    const weekday = anchor(ymd).getUTCDay();
    const events = [...(byDay.get(date) ?? []), ...(opts.personal?.(date) ?? [])];
    if (weekday === 6) {
      events.push({
        type: 'shabbat',
        key: 'Shabbat',
        holidayId: null,
        en: 'Shabbat',
        he: 'שבת',
        parsha: parshaByDay.get(date) ?? null,
      });
    }
    events.sort((a, b) => EVENT_TYPE_ORDER.indexOf(a.type) - EVENT_TYPE_ORDER.indexOf(b.type));
    days.push({
      date,
      year: ymd.y,
      month: ymd.m,
      day: ymd.d,
      weekday,
      hebrew: hebrewInfo(ymd),
      events,
      times: (times.get(date) ?? []).filter((t) => civilDay(t.at, loc.timeZone) === date),
    });
  }
  return days;
}

function civilTitle(year: number, month: number): { en: string; he: string } {
  const at = new Date(Date.UTC(year, month - 1, 15));
  const fmt = (locale: string) =>
    new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(at);
  return { en: fmt('en-US'), he: fmt('he-IL') };
}

function hebrewTitle(year: number, month: number): { en: string; he: string } {
  const name = HDate.getMonthName(month, year);
  return {
    en: `${name} ${year}`,
    he: `${Locale.gettext(name, HE_LOCALE)} ${gematriya(year)}`,
  };
}

/**
 * The weeks (Sunday first) that cover a month, padded with the neighbouring days. In `civil`
 * mode `year`/`month` are the civil year and month 1..12; in `hebrew` mode they are the Hebrew
 * year and the hebcal month number (Nisan = 1 ... Tishrei = 7, Adar I / II = 12 / 13).
 */
export function monthGrid(year: number, month: number, opts: CalendarOpts): MonthGrid {
  const mode = opts.mode ?? 'civil';
  let first: Ymd;
  let length: number;
  if (mode === 'hebrew') {
    first = fromGreg(new HDate(1, month, year).greg());
    length = HDate.daysInMonth(month, year);
  } else {
    first = { y: year, m: month, d: 1 };
    length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  }
  const lead = anchor(first).getUTCDay();
  const tail = (7 - ((lead + length) % 7)) % 7;
  const start = addDays(first, -lead);
  const all = buildDays(start, lead + length + tail, opts);
  const weeks: CalendarDay[][] = [];
  for (let i = 0; i < all.length; i += 7) {
    weeks.push(
      all.slice(i, i + 7).map((day, j) => ({
        ...day,
        inMonth: i + j >= lead && i + j < lead + length,
      })),
    );
  }
  return {
    mode,
    year,
    month,
    title: mode === 'hebrew' ? hebrewTitle(year, month) : civilTitle(year, month),
    weeks,
  };
}

/** The month before (`delta` -1) or after (+1), in the same calendar as `mode`. */
export function shiftMonth(
  mode: CalendarMode,
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  if (mode === 'civil') {
    const t = new Date(Date.UTC(year, month - 1 + delta, 1));
    return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1 };
  }
  let hd = new HDate(1, month, year);
  for (let i = 0; i < Math.abs(delta); i++) {
    hd = delta > 0 ? new HDate(hd.abs() + hd.daysInMonth()) : new HDate(hd.abs() - 1);
    hd = new HDate(1, hd.getMonth(), hd.getFullYear());
  }
  return { year: hd.getFullYear(), month: hd.getMonth() };
}

/** The year and month (in `mode`'s calendar) that contain a civil 'YYYY-MM-DD' day. */
export function monthContaining(date: string, mode: CalendarMode): { year: number; month: number } {
  const ymd = parseIso(date);
  if (mode === 'civil') return { year: ymd.y, month: ymd.m };
  const hd = new HDate(localNoon(ymd));
  return { year: hd.getFullYear(), month: hd.getMonth() };
}

/**
 * The civil day whose Hebrew date is in effect at `now`: the Hebrew day begins at sunset, so
 * from sunset on it is the next civil day. Polar days without a sunset never roll over early.
 */
export function currentCalendarDay(now: Date, loc: Loc): string {
  const today = civilDay(now, loc.timeZone);
  const sunset = getZmanim(now, loc).sunset;
  if (sunset && now.getTime() >= sunset.getTime()) return iso(addDays(parseIso(today), 1));
  return today;
}

/**
 * The next `days` days from the civil day `from` that have something on them, for the agenda
 * list. The daily Omer count is left out (it would fill weeks of the list); candle-lighting
 * and havdalah days without an event of their own are kept.
 */
export function agenda(from: string, days: number, opts: CalendarOpts): CalendarDay[] {
  return buildDays(parseIso(from), days, opts)
    .map((d) => ({ ...d, inMonth: true, events: d.events.filter((e) => e.type !== 'omer') }))
    .filter((d) => d.events.length > 0 || d.times.length > 0);
}

/** Whole days between two civil days (b - a). */
export function daysBetween(a: string, b: string): number {
  const x = parseIso(a);
  const y = parseIso(b);
  return Math.round((Date.UTC(y.y, y.m - 1, y.d) - Date.UTC(x.y, x.m - 1, x.d)) / DAY_MS);
}
