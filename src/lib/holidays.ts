/**
 * Holidays guide: bundled how-to content per holiday, plus the calendar-order list of
 * upcoming holidays. Dates are never stored; they come from @hebcal/core. No React.
 */

import { HDate, HebrewCalendar } from '@hebcal/core';

import holidaysJson from '@/content/holidays.json';

import { dayIn, getHebrewDate, type Lang } from './calendar';
import type { Bilingual, Tradition } from './daily';

export type HolidayItem = Bilingual & {
  source?: string;
  tradition?: Tradition;
  /** prep items only: roughly how many days ahead to get it. */
  leadDays?: number;
  /** prep items only: position in the full (both traditions) prep list, a stable tick key. */
  n?: number;
};

export type Holiday = {
  id: string;
  titleEn: string;
  titleHe: string;
  blurbEn: string;
  blurbHe: string;
  prep: HolidayItem[];
  observe: HolidayItem[];
  avoid: HolidayItem[];
  customs: HolidayItem[];
  siddur?: Bilingual[];
};

const holidays = holidaysJson as Holiday[];

/** The item lists shown on the detail screen, in order. */
export const HOLIDAY_LISTS = ['prep', 'observe', 'avoid', 'customs'] as const;
export type HolidayList = (typeof HOLIDAY_LISTS)[number];

function forTradition(holiday: Holiday, tradition: Tradition): Holiday {
  const keep = (i: HolidayItem) => i.tradition === undefined || i.tradition === tradition;
  return {
    ...holiday,
    prep: holiday.prep.map((i, n) => ({ ...i, n })).filter(keep),
    observe: holiday.observe.filter(keep),
    avoid: holiday.avoid.filter(keep),
    customs: holiday.customs.filter(keep),
  };
}

/** Every holiday's content, with items for the other tradition removed. */
export function getHolidays(tradition: Tradition): Holiday[] {
  return holidays.map((h) => forTradition(h, tradition));
}

/** One holiday by id; null if unknown. */
export function getHoliday(id: string, tradition: Tradition): Holiday | null {
  const holiday = holidays.find((h) => h.id === id);
  return holiday ? forTradition(holiday, tradition) : null;
}

/** A holiday's display name in `lang`; the id itself if unknown. */
export function holidayTitle(id: string, lang: Lang): string {
  const holiday = holidays.find((h) => h.id === id);
  return holiday ? (lang === 'he' ? holiday.titleHe : holiday.titleEn) : id;
}

/**
 * How hebcal event descriptions (with numbers such as the year or day stripped by the
 * patterns) map to our holiday ids. `null` means deliberately not a guide entry.
 * Order matters: the first matching rule wins.
 */
const RULES: [RegExp, string | null][] = [
  // Not in the guide.
  [/^Erev /, null],
  [/^Rosh Hashana LaBehemot/, null],
  [/^(Shushan )?Purim Katan/, null],
  [/^Chag HaBanot/, null],
  [/^Ta'anit Bechorot/, null],
  [/^Pesach Sheni/, null],
  [/^Tu B'Av/, null],
  [/^Leil Selichot/, null],
  // In the guide.
  [/^Rosh Hashana/, 'rosh-hashana'],
  [/^Tzom Gedaliah/, 'tzom-gedalia'],
  [/^Yom Kippur/, 'yom-kippur'],
  [/^(Sukkot|Shmini Atzeret|Simchat Torah)/, 'sukkot'],
  [/^Chanukah/, 'chanukah'],
  [/^Asara B'Tevet/, 'asara-btevet'],
  [/^Tu BiShvat/, 'tu-bishvat'],
  [/^Ta'anit Esther/, 'taanit-esther'],
  [/^(Shushan )?Purim$/, 'purim'],
  [/^Pesach /, 'pesach'],
  [/^Lag BaOmer/, 'lag-baomer'],
  [/^Shavuot/, 'shavuot'],
  [/^Tzom Tammuz/, 'shiva-asar-btammuz'],
  [/^Tish'a B'Av/, 'tisha-bav'],
  [/^Rosh Chodesh/, 'rosh-chodesh'],
];

/** The guide id for a hebcal event description; null for events the guide does not cover. */
export function holidayIdFor(desc: string): string | null {
  for (const [pattern, id] of RULES) if (pattern.test(desc)) return id;
  return null;
}

/** True when the description is either mapped to an entry or deliberately skipped. */
export function isKnownEvent(desc: string): boolean {
  return RULES.some(([pattern]) => pattern.test(desc));
}

export type HolidayOccurrence = {
  id: string;
  /** Civil day the holiday starts (local noon). */
  start: Date;
  /** Civil day the holiday ends (local noon). */
  end: Date;
  /** Whole days from today to `start`; 0 if it starts today or is under way. */
  daysUntil: number;
  /** True when it started before today but has not ended yet. */
  inProgress: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const LOOK_BACK_DAYS = 12; // longest holiday cluster is Sukkot to Simchat Torah, 10 days
const LOOK_AHEAD_DAYS = 400; // long enough that every entry appears at least once

function dayNumber(date: Date): number {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

function noon(dayNum: number): Date {
  const d = new Date(dayNum * DAY_MS);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12);
}

/**
 * Holidays in calendar order starting from today (in `timeZone`): one entry per holiday,
 * the soonest occurrence that has not ended yet. Multi-day holidays (Sukkot to Simchat
 * Torah, Pesach, Chanukah) are one entry from first to last day.
 */
export function upcomingHolidays(now: Date, timeZone: string, israel: boolean): HolidayOccurrence[] {
  const today = dayNumber(dayIn(now, timeZone));
  const events = HebrewCalendar.calendar({
    start: new HDate(noon(today - LOOK_BACK_DAYS)),
    end: new HDate(noon(today + LOOK_AHEAD_DAYS)),
    il: israel,
    noMinorFast: false,
    noModern: true,
    noSpecialShabbat: true,
    noRoshChodesh: false,
    sedrot: false,
    omer: false,
  });

  const groups: { id: string; start: number; end: number }[] = [];
  const last = new Map<string, { id: string; start: number; end: number }>();
  const dated = events
    .map((e) => ({ id: holidayIdFor(e.getDesc()), day: dayNumber(e.getDate().greg()) }))
    .sort((a, b) => a.day - b.day);
  for (const { id, day } of dated) {
    if (!id) continue;
    const prev = last.get(id);
    if (prev && day <= prev.end + 1) {
      prev.end = Math.max(prev.end, day);
    } else {
      const group = { id, start: day, end: day };
      groups.push(group);
      last.set(id, group);
    }
  }

  const seen = new Set<string>();
  const result: HolidayOccurrence[] = [];
  for (const g of groups) {
    if (g.end < today || seen.has(g.id)) continue;
    seen.add(g.id);
    result.push({
      id: g.id,
      start: noon(g.start),
      end: noon(g.end),
      daysUntil: Math.max(0, g.start - today),
      inProgress: g.start < today,
    });
  }
  return result;
}

/** The Hebrew date the holiday starts on, e.g. "1 Tishrei 5787". */
export function holidayHebrewDate(occurrence: HolidayOccurrence, lang: Lang): string {
  return getHebrewDate(occurrence.start, lang);
}

/** Days ahead the Home card starts to appear. */
export const PREP_CARD_DAYS = 21;

/** Minor days that never get a Home card. */
const NO_CARD = new Set(['rosh-chodesh', 'tu-bishvat', 'lag-baomer']);

/** The holiday the Home prep card is about: the first one still ahead, within 21 days. */
export function prepCardOccurrence(occurrences: HolidayOccurrence[]): HolidayOccurrence | null {
  return (
    occurrences.find((o) => !o.inProgress && o.daysUntil <= PREP_CARD_DAYS && !NO_CARD.has(o.id)) ?? null
  );
}

/** Identifies one holiday in one Hebrew year, so ticks start fresh each year. */
export function prepYearKey(occurrence: HolidayOccurrence): string {
  return `${occurrence.id}:${new HDate(occurrence.start).getFullYear()}`;
}

/** True when the item's usual lead time has already passed. */
export function isPrepOverdue(item: HolidayItem, daysUntil: number): boolean {
  return item.leadDays !== undefined && daysUntil < item.leadDays;
}

/** Prep items not yet ticked, the ones needed earliest (largest `leadDays`) first. */
export function nextPrepItems(
  holiday: Holiday,
  isDone: (item: HolidayItem) => boolean,
  limit = 3,
): HolidayItem[] {
  return holiday.prep
    .map((item, i) => ({ item, i }))
    .filter(({ item }) => !isDone(item))
    .sort((a, b) => (b.item.leadDays ?? 0) - (a.item.leadDays ?? 0) || a.i - b.i)
    .slice(0, limit)
    .map(({ item }) => item);
}
