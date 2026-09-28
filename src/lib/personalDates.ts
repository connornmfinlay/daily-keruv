// Personal dates: yahrzeits, Hebrew birthdays and the anniversary of starting the keruv
// journey, kept on the Hebrew calendar. Pure TypeScript (hebcal, no React).
//
// PRIVACY: names and dates never leave the device. Nothing here is sent to the partner sync.
//
// RULES USED for the days that do not exist in every year (the "edge cases"):
//
//  * Birthdays and anniversaries follow Reingold & Dershowitz, "Calendrical Calculations"
//    (Cambridge University Press, 4th ed., p. 111 "Hebrew birthdays and anniversaries"),
//    as implemented by hebcal `HebrewCalendar.getBirthdayOrAnniversary`:
//      - born in Adar of an ordinary year, or Adar II of a leap year: always in the last month
//        of the year (Adar, or Adar II in a leap year);
//      - born on 1-29 Adar I of a leap year: Adar I in a leap year, Adar in an ordinary year;
//      - born on 30 Cheshvan, 30 Kislev or 30 Adar I in a year where that day does not
//        exist: the 1st of the following month (Kislev, Tevet, Nisan).
//    This matches the Rema on Orach Chayim 568:7 for those born in Adar (Adar II in a leap
//    year). Customs for other cases vary; the screen says to ask a rabbi.
//
//  * Yahrzeits follow the same book (p. 113) and hebcal `getYahrzeit`, with one override:
//      - died 30 Cheshvan, year without a 30th: the day before Rosh Chodesh Kislev
//        (29 Cheshvan); died 30 Kislev, year without a 30th: 29 Kislev (day before Tevet 1);
//      - died 30 Adar I (leap year), ordinary year: 30 Shevat;
//      - died in Adar II: the last month of the year (Adar, or Adar II);
//      - died in Adar of an ORDINARY year, remembered in a LEAP year: Adar II. The book's
//        algorithm would give Adar I; we use Adar II, the ruling of the Rema (Yoreh De'ah
//        402:12) that is the common Ashkenazi practice. Some observe Adar I, or both. This
//        is the `adarRule` option ('adarII' by default, 'adarI' for the book's rule).
//      - the first yahrzeit is in the year after the death (never the original year).
//    Sephardi practice for these edge cases is not established here; the app tells users to
//    ask their rabbi.
//
//  * A civil date after nightfall (tzeit) is already the next Hebrew day. The user says
//    whether the event was after nightfall (`afterNightfall`); we then add one day.
//  * A yahrzeit begins at nightfall of the evening before its date.
import { HDate, HebrewCalendar, Locale, months } from '@hebcal/core';

import type { CalendarEvent } from './jewishCalendar';
import type { Loc } from './calendar';
import { getZmanim } from './calendar';
import { shiftDay, type CivilDay } from './holidayDates';
import { dayOf, inQuietHours, zonedTime } from './notifications';
import type { NotificationPrefs, PlannedNotification } from './notifications';
import { getRestWindows, type RestOpts } from './shabbat';

export type PersonalKind = 'yahrzeit' | 'birthday' | 'anniversary';
export const PERSONAL_KINDS: PersonalKind[] = ['yahrzeit', 'birthday', 'anniversary'];

/** A Hebrew date. `month` is the hebcal month number (Adar I = 12, Adar II = 13; Adar = 12). */
export type HebrewDateParts = { year: number; month: number; day: number };

export type PersonalDate = {
  id: string;
  name: string;
  kind: PersonalKind;
  /** The date on the Hebrew calendar (of the death, birth or start). */
  hebrew: HebrewDateParts;
  /** The civil date the user typed ('YYYY-MM-DD'), kept only to fill the edit form. */
  civil?: string;
  afterNightfall?: boolean;
};

export type AdarRule = 'adarII' | 'adarI';
export type OccurrenceOpts = { adarRule?: AdarRule };

const HE_LOCALE = 'he-x-NoNikud';
const MIN_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MIN_MS;

const dayNum = (d: CivilDay) => d.y * 10000 + d.m * 100 + d.d;
const isoOf = ({ y, m, d }: CivilDay) =>
  `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export function parseIso(iso: string): CivilDay | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const day = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
  const t = new Date(Date.UTC(day.y, day.m - 1, day.d));
  const ok = t.getUTCFullYear() === day.y && t.getUTCMonth() + 1 === day.m && t.getUTCDate() === day.d;
  return ok && day.y >= 1 ? day : null;
}

/** Whole civil days from `a` to `b`. */
function daysBetween(a: CivilDay, b: CivilDay): number {
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / DAY_MS);
}

function toHDate(day: CivilDay): HDate {
  return new HDate(new Date(day.y, day.m - 1, day.d, 12));
}

function toCivil(hd: HDate): CivilDay {
  const g = hd.greg();
  return { y: g.getFullYear(), m: g.getMonth() + 1, d: g.getDate() };
}

/** The Hebrew date of a civil date; after nightfall it is already the next Hebrew day. */
export function hebrewFromCivil(iso: string, afterNightfall = false): HebrewDateParts | null {
  const day = parseIso(iso);
  if (!day) return null;
  const hd = toHDate(afterNightfall ? shiftDay(day, 1) : day);
  return { year: hd.getFullYear(), month: hd.getMonth(), day: hd.getDate() };
}

export function isValidHebrewDate({ year, month, day }: HebrewDateParts): boolean {
  if (!Number.isInteger(year) || year < 1 || year > 9999) return false;
  if (!Number.isInteger(month) || month < 1 || month > HDate.monthsInYear(year)) return false;
  return Number.isInteger(day) && day >= 1 && day <= HDate.daysInMonth(month, year);
}

/** Month choices for a Hebrew year, in calendar order starting from Tishrei. */
export function monthsOfYear(year: number): { month: number; en: string; he: string }[] {
  const order = [
    months.TISHREI,
    months.CHESHVAN,
    months.KISLEV,
    months.TEVET,
    months.SHVAT,
    ...(HDate.isLeapYear(year) ? [months.ADAR_I, months.ADAR_II] : [months.ADAR_I]),
    months.NISAN,
    months.IYYAR,
    months.SIVAN,
    months.TAMUZ,
    months.AV,
    months.ELUL,
  ];
  return order.map((month) => {
    const en = new HDate(1, month, year).getMonthName();
    return { month, en, he: Locale.gettext(en, HE_LOCALE) };
  });
}

/** Same-year civil date of a Hebrew date, for the edit form. */
export function civilFromHebrew(parts: HebrewDateParts): string | null {
  if (!isValidHebrewDate(parts)) return null;
  return isoOf(toCivil(new HDate(parts.day, parts.month, parts.year)));
}

/** The date of `entry` in Hebrew year `hyear`, or undefined when there is none (see the rules above). */
export function occurrenceInYear(
  entry: Pick<PersonalDate, 'kind' | 'hebrew'>,
  hyear: number,
  opts: OccurrenceOpts = {},
): HDate | undefined {
  const { year, month, day } = entry.hebrew;
  if (!isValidHebrewDate(entry.hebrew)) return undefined;
  const orig = new HDate(day, month, year);
  if (entry.kind !== 'yahrzeit') return HebrewCalendar.getBirthdayOrAnniversary(hyear, orig);
  if (hyear <= year) return undefined;
  const ordinaryAdar = month === months.ADAR_I && !HDate.isLeapYear(year);
  if ((opts.adarRule ?? 'adarII') === 'adarII' && ordinaryAdar && HDate.isLeapYear(hyear)) {
    return new HDate(day, months.ADAR_II, hyear);
  }
  return HebrewCalendar.getYahrzeit(hyear, orig);
}

export type Occurrence = {
  entry: PersonalDate;
  /** The civil day of the (Hebrew) date. A yahrzeit begins at nightfall the evening before. */
  day: CivilDay;
  hebrew: { en: string; he: string };
  /** Hebrew years since the original date (the 1st yahrzeit, 18th birthday...). */
  years: number;
};

function describe(entry: PersonalDate, hd: HDate): Occurrence {
  return {
    entry,
    day: toCivil(hd),
    hebrew: { en: `${hd.getDate()} ${hd.getMonthName()} ${hd.getFullYear()}`, he: hd.renderGematriya(true) },
    years: hd.getFullYear() - entry.hebrew.year,
  };
}

/** The first occurrence on or after `from` (a civil day), or null for an invalid entry. */
export function nextOccurrence(entry: PersonalDate, from: CivilDay, opts?: OccurrenceOpts): Occurrence | null {
  const start = toHDate(from).getFullYear();
  for (let hy = Math.max(start, entry.hebrew.year); hy <= start + 2; hy++) {
    const hd = occurrenceInYear(entry, hy, opts);
    if (hd && dayNum(toCivil(hd)) >= dayNum(from)) return describe(entry, hd);
  }
  return null;
}

/** Occurrences of every entry whose civil day is in [first, last], in date order. */
export function occurrencesBetween(
  entries: PersonalDate[],
  first: CivilDay,
  last: CivilDay,
  opts?: OccurrenceOpts,
): Occurrence[] {
  const out: Occurrence[] = [];
  const y0 = toHDate(first).getFullYear();
  const y1 = toHDate(last).getFullYear();
  for (const entry of entries) {
    for (let hy = y0; hy <= y1; hy++) {
      const hd = occurrenceInYear(entry, hy, opts);
      if (!hd) continue;
      const day = toCivil(hd);
      if (dayNum(day) >= dayNum(first) && dayNum(day) <= dayNum(last)) out.push(describe(entry, hd));
    }
  }
  return out.sort((a, b) => dayNum(a.day) - dayNum(b.day) || a.entry.id.localeCompare(b.entry.id));
}

const EVENT_LABEL: Record<PersonalKind, { en: string; he: string }> = {
  yahrzeit: { en: 'Yahrzeit', he: 'יארצייט' },
  birthday: { en: 'Birthday', he: 'יום הולדת' },
  anniversary: { en: 'Anniversary', he: 'יום השנה' },
};

/**
 * The `CalendarOpts.personal` hook for the calendar screen: the user's saved dates as
 * calendar events on a civil 'YYYY-MM-DD'. Names are shown on this device only.
 */
export function personalCalendarHook(
  entries: PersonalDate[],
  opts?: OccurrenceOpts,
): (date: string) => CalendarEvent[] {
  if (entries.length === 0) return () => [];
  return (date) => {
    const day = parseIso(date);
    if (!day) return [];
    return occurrencesBetween(entries, day, day, opts).map(({ entry }) => ({
      type: 'personal',
      key: `personal:${entry.id}`,
      holidayId: null,
      en: `${EVENT_LABEL[entry.kind].en}: ${entry.name}`,
      he: `${EVENT_LABEL[entry.kind].he}: ${entry.name}`,
    }));
  };
}

export type HomeLine = { id: string; kind: PersonalKind; name: string; when: 'today' | 'tonight' };

/** Lines for the Home screen: "Yahrzeit of X tonight" the day before, "today" on the day. */
export function homeLines(entries: PersonalDate[], today: CivilDay, opts?: OccurrenceOpts): HomeLine[] {
  const out: HomeLine[] = [];
  for (const o of occurrencesBetween(entries, today, shiftDay(today, 1), opts)) {
    const isToday = dayNum(o.day) === dayNum(today);
    if (o.entry.kind === 'yahrzeit') {
      out.push({ id: o.entry.id, kind: 'yahrzeit', name: o.entry.name, when: isToday ? 'today' : 'tonight' });
    } else if (isToday) {
      out.push({ id: o.entry.id, kind: o.entry.kind, name: o.entry.name, when: 'today' });
    }
  }
  return out;
}

export type PersonalReminderOpts = OccurrenceOpts & {
  /** What to call the person in the notification text (a generic phrase keeps the name private). */
  nameFor: (entry: PersonalDate) => string;
  quietHours?: NotificationPrefs['quietHours'];
  /** Clock time for birthday / anniversary reminders. Default 08:00. */
  morningHhmm?: string;
  /** Minutes before sunset on the evening before a yahrzeit. Default 30. */
  eveMinutesBeforeSunset?: number;
  /** How far before candle lighting a moved reminder fires. Default 30. */
  beforeCandlesMinutes?: number;
};

function parseHhmm(hhmm: string): [number, number] {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? [Number(m[1]), Number(m[2])] : [8, 0];
}

/**
 * Reminders for saved dates over `days` civil days from `from`, in `loc`:
 *  - yahrzeit: the evening before (it begins at nightfall), shortly before sunset so there is
 *    time to light a candle;
 *  - birthday / anniversary: the morning of the day.
 * Never on Shabbat or Yom Tov (candle lighting to havdalah) and not in quiet hours. A
 * reminder that would land inside a rest window moves to just before candle lighting; a
 * yahrzeit whose evening is Shabbat itself moves to havdalah, when the yahrzeit has begun.
 * The result has no names unless `nameFor` supplies one.
 */
export function planPersonalReminders(
  entries: PersonalDate[],
  from: Date,
  days: number,
  loc: Loc,
  restOpts: RestOpts,
  opts: PersonalReminderOpts,
): PlannedNotification[] {
  if (days <= 0 || entries.length === 0) return [];
  const tz = loc.timeZone;
  const firstDay = dayOf(from, tz);
  const lastDay = shiftDay(firstDay, days - 1);
  const until = zonedTime(shiftDay(firstDay, days), 0, 0, tz);
  // A moved reminder can come from a day up to a few days after the plan window.
  const LOOKAHEAD = 5;
  const windows = getRestWindows(from, new Date(until.getTime() + LOOKAHEAD * DAY_MS), loc, restOpts);
  const before = (opts.beforeCandlesMinutes ?? 30) * MIN_MS;
  const [mh, mm] = parseHhmm(opts.morningHhmm ?? '08:00');
  const out: PlannedNotification[] = [];

  const push = (o: Occurrence, fireAt: Date, eventDay: CivilDay, kind: PersonalKind) => {
    if (fireAt < from || fireAt >= until) return;
    if (windows.some((w) => w.start <= fireAt && fireAt < w.end)) return;
    if (inQuietHours(fireAt, opts.quietHours ?? null, tz)) return;
    const ahead = daysBetween(dayOf(fireAt, tz), eventDay);
    const name = opts.nameFor(o.entry);
    const base = `personalDates.notify.${kind}`;
    const titleKey =
      kind === 'yahrzeit'
        ? ahead <= 1
          ? base
          : `${base}Ahead`
        : ahead <= 0
          ? base
          : ahead === 1
            ? `${base}Tomorrow`
            : `${base}Ahead`;
    out.push({
      reminderId: `personal-${o.entry.id}`,
      fireAt,
      kind,
      titleKey,
      params: ahead > 1 ? { name, days: ahead } : { name },
    });
  };

  // Occurrences whose reminder may fall in the plan: events from today up to the look-ahead.
  const scanFirst = firstDay;
  const scanLast = shiftDay(lastDay, LOOKAHEAD);
  for (const o of occurrencesBetween(entries, scanFirst, scanLast, opts)) {
    if (o.entry.kind === 'yahrzeit') {
      const eve = shiftDay(o.day, -1);
      const sunset = getZmanim(zonedTime(eve, 12, 0, tz), loc).sunset;
      let fireAt = sunset
        ? new Date(sunset.getTime() - (opts.eveMinutesBeforeSunset ?? 30) * MIN_MS)
        : zonedTime(eve, 17, 0, tz);
      const opens = windows.find((w) => dayNum(dayOf(w.start, tz)) === dayNum(eve));
      if (opens && opens.start.getTime() - before < fireAt.getTime()) {
        fireAt = new Date(opens.start.getTime() - before); // erev Shabbat / Yom Tov: light first
      } else {
        const rest = windows.find((w) => w.start <= fireAt && fireAt < w.end);
        if (rest) {
          // The evening is Shabbat / Yom Tov itself: havdalah if that is still the evening,
          // otherwise (a long Yom Tov run) before it starts.
          fireAt =
            dayNum(dayOf(rest.end, tz)) <= dayNum(eve)
              ? rest.end
              : new Date(rest.start.getTime() - before);
        }
      }
      push(o, fireAt, o.day, 'yahrzeit');
    } else {
      let fireAt = zonedTime(o.day, mh, mm, tz);
      const rest = windows.find((w) => w.start <= fireAt && fireAt < w.end);
      if (rest) fireAt = new Date(rest.start.getTime() - before);
      push(o, fireAt, o.day, o.entry.kind);
    }
  }
  return out.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime() || a.reminderId.localeCompare(b.reminderId));
}
