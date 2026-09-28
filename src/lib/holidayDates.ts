/**
 * Calendar lookups the holiday reminders need: fast days, Chanukah nights and the days to
 * remind about holiday preparation. Civil days only; times are worked out by the planner.
 * Pure TypeScript (hebcal, no React).
 */
import { flags, HDate, HebrewCalendar } from '@hebcal/core';

import { getHolidays, holidayIdFor, upcomingHolidays } from './holidays';

/** A civil calendar day; `m` is 1-based. */
export type CivilDay = { y: number; m: number; d: number };

export type FastDay = {
  /** Holidays guide id, e.g. "yom-kippur". */
  id: string;
  /** The civil day of the fast (which may begin the evening before). */
  day: CivilDay;
  /** Yom Kippur and Tisha B'Av: the fast begins at sunset the evening before. */
  major: boolean;
};

export type ChanukahNight = {
  /** The civil day whose evening the candles are lit. */
  day: CivilDay;
  /** 1..8: which night, and so how many candles. */
  night: number;
};

export type PrepDay = {
  holidayId: string;
  /** The first civil day of the holiday. */
  start: CivilDay;
  /** Days before `start` to remind. */
  leadDays: number;
};

function noon(day: CivilDay): Date {
  return new Date(day.y, day.m - 1, day.d, 12);
}

function civil(date: Date): CivilDay {
  return { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() };
}

export function shiftDay(day: CivilDay, n: number): CivilDay {
  const t = new Date(Date.UTC(day.y, day.m - 1, day.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

function events(first: CivilDay, last: CivilDay, israel: boolean) {
  return HebrewCalendar.calendar({
    start: new HDate(noon(first)),
    end: new HDate(noon(last)),
    il: israel,
    noMinorFast: false,
    noModern: true,
    noSpecialShabbat: true,
    noRoshChodesh: true,
    sedrot: false,
    omer: false,
  });
}

/**
 * Fast days from `first` to `last` inclusive, as hebcal dates them (so a Tisha B'Av that
 * falls on Shabbat appears on the Sunday). Ta'anit Bechorot is left out: it is not in the
 * Holidays guide.
 */
export function fastDaysBetween(first: CivilDay, last: CivilDay, israel: boolean): FastDay[] {
  const out: FastDay[] = [];
  for (const e of events(first, last, israel)) {
    const f = e.getFlags();
    if (!(f & (flags.MINOR_FAST | flags.MAJOR_FAST))) continue;
    const id = holidayIdFor(e.getDesc());
    if (!id) continue;
    out.push({ id, day: civil(e.getDate().greg()), major: (f & flags.MAJOR_FAST) !== 0 });
  }
  return out;
}

/** The Chanukah nights whose candle lighting falls on a civil day from `first` to `last`. */
export function chanukahNightsBetween(first: CivilDay, last: CivilDay, israel: boolean): ChanukahNight[] {
  const out: ChanukahNight[] = [];
  for (const e of events(first, last, israel)) {
    if (!(e.getFlags() & flags.CHANUKAH_CANDLES)) continue;
    const night = /Chanukah: (\d)/.exec(e.getDesc());
    // hebcal dates each night on the civil day of the evening it is lit.
    if (night) out.push({ day: civil(e.getDate().greg()), night: Number(night[1]) });
  }
  return out;
}

/**
 * The distinct prep lead times for a holiday across both traditions, longest first. We
 * remind at the earliest and the latest, so each holiday gets at most two nudges.
 */
function leadTimes(holidayId: string): number[] {
  const leads = new Set<number>();
  for (const tradition of ['ashkenazi', 'sephardi'] as const) {
    const holiday = getHolidays(tradition).find((h) => h.id === holidayId);
    for (const item of holiday?.prep ?? []) {
      if (item.leadDays !== undefined && item.leadDays > 0) leads.add(item.leadDays);
    }
  }
  const sorted = [...leads].sort((a, b) => b - a);
  return sorted.length > 1 ? [sorted[0], sorted[sorted.length - 1]] : sorted;
}

/**
 * The longest prep lead time (days) in `holidays.json` across both traditions, so planners can
 * look far enough ahead without a hard-coded number.
 */
export function maxPrepLeadDays(): number {
  let max = 0;
  for (const tradition of ['ashkenazi', 'sephardi'] as const) {
    for (const holiday of getHolidays(tradition)) {
      for (const item of holiday.prep ?? []) {
        if (item.leadDays !== undefined && item.leadDays > max) max = item.leadDays;
      }
    }
  }
  return max;
}

/** How many days a reminder can be moved earlier to avoid Shabbat / Yom Tov. */
export const MAX_PREP_SHIFT_DAYS = 3;

/** Days ahead the planner must look so every `holidayPrep` reminder is found, from the data. */
export function prepHorizonDays(): number {
  return maxPrepLeadDays() + 1;
}

/**
 * The prep reminders (from `holidays.json` `leadDays`) for the next occurrence of every
 * holiday. The caller keeps those whose day (start minus lead) it is planning.
 */
export function holidayPrepDays(from: Date, timeZone: string, israel: boolean): PrepDay[] {
  const out: PrepDay[] = [];
  for (const occ of upcomingHolidays(from, timeZone, israel)) {
    if (occ.inProgress) continue;
    for (const leadDays of leadTimes(occ.id)) {
      out.push({ holidayId: occ.id, start: civil(occ.start), leadDays });
    }
  }
  return out;
}
