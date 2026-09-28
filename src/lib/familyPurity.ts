// Family purity helper: calendar arithmetic over dates the user enters. Pure TypeScript, no React.
//
// This module only CONVERTS and COUNTS dates. It never returns a halachic status (no
// tahor/tamei, no "permitted"), never predicts anything (no onot or vestot) and never
// interprets what a person saw or felt. Numbers of days are the user's own customs.
// Spec: .work/research/family-purity.md
import { flags, HDate, HebrewCalendar } from '@hebcal/core';

import { getHebrewDate, getZmanim, type Lang, type Loc } from './calendar';
import { planNotifications, zonedTime, type PlannedNotification, type Reminder } from './notifications';
import { getRestWindows, type RestKind, type RestOpts } from './shabbat';
import { civilDay, localNoon } from './time';

// ---------------------------------------------------------------- types

export type NightBoundary =
  | { kind: 'tzeit' }
  | { kind: 'sunset' }
  | { kind: 'minutesAfterSunset'; minutes: number };

export type FamilyPurityCustoms = {
  /** Days from day 1 to the earliest day the user's setting allows for the hefsek date. */
  minNiddahDays: number;
  /** The count the user's rabbi gave, in days after the hefsek date, before the mikveh night. */
  cleanDays: number;
  /** Display only: the sunset line reads "sunset minus N minutes". */
  hefsekMarginMinutes: number;
  nightBoundary: NightBoundary;
};

/** Widely taught starting points, shown as defaults and never as rulings. */
export const DEFAULT_CUSTOMS: FamilyPurityCustoms = {
  minNiddahDays: 5,
  cleanDays: 7,
  hefsekMarginMinutes: 0,
  nightBoundary: { kind: 'tzeit' },
};

export const CUSTOM_LIMITS = {
  minNiddahDays: { min: 3, max: 14 },
  cleanDays: { min: 1, max: 14 },
  hefsekMarginMinutes: { min: 0, max: 30 },
  minutesAfterSunset: { min: 1, max: 120 },
} as const;

/** Only dates and the user's customs are ever stored. No notes, colours, results or medical fields. */
export type Entry = {
  id: string;
  /** ISO instant the record was made. */
  createdAt: string;
  /** Civil date of the daytime of the Hebrew day the user counts as day 1. */
  dayOne: string;
  /** Set when the user typed a moment and had it converted. */
  dayOneMoment?: { instant: string; classified: MomentKind; userChoseNextDay?: boolean };
  /** Civil date the user gives as the hefsek date. */
  hefsek?: string;
  /** Civil date whose evening is the mikveh night, when the rabbi gave a date. It wins over the computed one. */
  mikveh?: string;
  /** Customs when the entry was saved, so editing customs later never rewrites the entry. */
  customsSnapshot: FamilyPurityCustoms;
};

export type PrivateReminderKind = 'earliestHefsek' | 'mikvehNight' | 'dayBeforeRest';

export type ReminderRule = {
  id: string;
  kind: PrivateReminderKind;
  enabled: boolean;
  at: { type: 'clock'; hhmm: string } | { type: 'zman'; zman: 'sunset'; offsetMinutes: number };
  /** 0 = on the date itself, 1 = the day before. */
  daysBefore: 0 | 1;
};

export const MAX_ENTRIES = 60;
/** The session re-locks when the app was in the background for longer than this. */
export const RELOCK_AFTER_MS = 60 * 1000;

export function defaultReminderRules(): ReminderRule[] {
  return [
    { id: 'earliestHefsek', kind: 'earliestHefsek', enabled: false, at: { type: 'zman', zman: 'sunset', offsetMinutes: -60 }, daysBefore: 0 },
    { id: 'mikvehNight', kind: 'mikvehNight', enabled: false, at: { type: 'clock', hhmm: '15:00' }, daysBefore: 0 },
    { id: 'dayBeforeRest', kind: 'dayBeforeRest', enabled: false, at: { type: 'clock', hhmm: '14:00' }, daysBefore: 0 },
  ];
}

// ---------------------------------------------------------------- civil dates

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True for a real calendar date written 'YYYY-MM-DD'. */
export function isIsoDate(text: string): boolean {
  const m = ISO.exec(text);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

function parts(date: string): { y: number; m: number; d: number } {
  const m = ISO.exec(date);
  if (!m) throw new Error('bad date');
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

/** Calendar arithmetic on a civil date (never millisecond maths, so DST cannot shift it). */
export function addDays(date: string, n: number): string {
  const { y, m, d } = parts(date);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** 0 = Sunday .. 6 = Saturday. */
export function weekdayOf(date: string): number {
  const { y, m, d } = parts(date);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Whole days from `a` to `b` (b - a). */
export function daysApart(a: string, b: string): number {
  const x = parts(a);
  const y = parts(b);
  return Math.round((Date.UTC(y.y, y.m - 1, y.d) - Date.UTC(x.y, x.m - 1, x.d)) / 86_400_000);
}

/** "Day N since the date you entered": 1 on `dayOne` itself. */
export function countDay(dayOne: string, today: string): number {
  return daysApart(dayOne, today) + 1;
}

/** Civil date to Hebrew date text, e.g. "26 Adar I 5787" or "כ״ו אדר א׳ תשפ״ז". */
export function toHebrew(date: string, lang: Lang): string {
  return getHebrewDate(localNoon(date), lang);
}

/** A civil date for display, e.g. "Fri, Oct 9, 2026". */
export function formatCivil(date: string, lang: Lang): string {
  const { y, m, d } = parts(date);
  return new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Hebrew date to civil date. `month` is hebcal's month number (1 = Nisan .. 13 = Adar II in leap years, 7 = Tishrei). */
export function fromHebrew(year: number, month: number, day: number): string | null {
  try {
    const hd = new HDate(day, month, year);
    // hebcal rolls impossible days over into the next month; reject them instead.
    if (hd.getDate() !== day || hd.getMonth() !== month || hd.getFullYear() !== year) return null;
    const g = hd.greg();
    const pad = (v: number) => String(v).padStart(2, '0');
    return `${g.getFullYear()}-${pad(g.getMonth() + 1)}-${pad(g.getDate())}`;
  } catch {
    return null;
  }
}

/** The Hebrew year, month (hebcal's numbering) and day of a civil date, for the date converter. */
export function hebrewParts(date: string): { year: number; month: number; day: number } {
  const hd = new HDate(localNoon(date));
  return { year: hd.getFullYear(), month: hd.getMonth(), day: hd.getDate() };
}

// ---------------------------------------------------------------- customs

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  return typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

/** Repairs customs read from storage: unknown or out-of-range values fall back to the defaults. */
export function sanitizeCustoms(value: unknown): FamilyPurityCustoms {
  const c = (value ?? {}) as Partial<FamilyPurityCustoms>;
  const L = CUSTOM_LIMITS;
  const b = c.nightBoundary as NightBoundary | undefined;
  const nightBoundary: NightBoundary =
    b?.kind === 'sunset'
      ? { kind: 'sunset' }
      : b?.kind === 'minutesAfterSunset'
        ? {
            kind: 'minutesAfterSunset',
            minutes: clamp(b.minutes, L.minutesAfterSunset.min, L.minutesAfterSunset.max, 50),
          }
        : { kind: 'tzeit' };
  return {
    minNiddahDays: clamp(c.minNiddahDays, L.minNiddahDays.min, L.minNiddahDays.max, DEFAULT_CUSTOMS.minNiddahDays),
    cleanDays: clamp(c.cleanDays, L.cleanDays.min, L.cleanDays.max, DEFAULT_CUSTOMS.cleanDays),
    hefsekMarginMinutes: clamp(
      c.hefsekMarginMinutes,
      L.hefsekMarginMinutes.min,
      L.hefsekMarginMinutes.max,
      DEFAULT_CUSTOMS.hefsekMarginMinutes,
    ),
    nightBoundary,
  };
}

// ---------------------------------------------------------------- date arithmetic from the user's numbers

/** The earliest day the user's own setting gives: day one plus (minimum days - 1). Not a ruling. */
export function earliestHefsekDate(dayOne: string, c: FamilyPurityCustoms): string {
  return addDays(dayOne, c.minNiddahDays - 1);
}

/** The civil date whose EVENING is the mikveh night: the hefsek date plus the user's count. */
export function mikvehNightDate(hefsek: string, c: FamilyPurityCustoms): string {
  return addDays(hefsek, c.cleanDays);
}

export type EntryDates = {
  earliestHefsek: string;
  /** null until a hefsek date or a date from the rabbi is entered. */
  mikvehNight: string | null;
  /** Shown as "from your numbers" or "you entered this". */
  mikvehSource: 'computed' | 'entered' | null;
};

export function entryDates(entry: Entry): EntryDates {
  const c = entry.customsSnapshot;
  const earliestHefsek = earliestHefsekDate(entry.dayOne, c);
  if (entry.mikveh) return { earliestHefsek, mikvehNight: entry.mikveh, mikvehSource: 'entered' };
  if (entry.hefsek) {
    return { earliestHefsek, mikvehNight: mikvehNightDate(entry.hefsek, c), mikvehSource: 'computed' };
  }
  return { earliestHefsek, mikvehNight: null, mikvehSource: null };
}

// ---------------------------------------------------------------- nightfall

function noonOn(date: string, loc: Loc): Date {
  const { y, m, d } = parts(date);
  return zonedTime({ y, m, d }, 12, 0, loc.timeZone);
}

function boundaryTime(z: ReturnType<typeof getZmanim>, b: NightBoundary): Date | null {
  if (b.kind === 'tzeit') return z.tzeit;
  if (b.kind === 'sunset') return z.sunset;
  return z.sunset ? new Date(z.sunset.getTime() + b.minutes * 60_000) : null;
}

export type MomentKind = 'day' | 'night' | 'twilight';

export type MomentInfo = {
  kind: MomentKind;
  /** Civil date of the daytime of the Hebrew day the moment belongs to; null in twilight, which the app never resolves. */
  hebrewDayDate: string | null;
  /** The two candidate days in twilight, else empty. The user chooses. */
  choices: string[];
  sunset: Date | null;
  boundary: Date | null;
};

/**
 * Which Hebrew day a moment the user entered belongs to. Before sunset it is the same civil
 * date; at or after the configured nightfall it is the next civil date; between the two
 * (bein hashmashot) the app does not choose and returns both dates.
 */
export function classifyMoment(instant: Date, loc: Loc, b: NightBoundary): MomentInfo {
  const date = civilDay(instant, loc.timeZone);
  const z = getZmanim(instant, loc);
  const sunset = z.sunset;
  const boundary = boundaryTime(z, b);
  const next = addDays(date, 1);
  if (!sunset || !boundary || instant < sunset) {
    return { kind: 'day', hebrewDayDate: date, choices: [], sunset, boundary };
  }
  if (instant >= boundary) {
    return { kind: 'night', hebrewDayDate: next, choices: [], sunset, boundary };
  }
  return { kind: 'twilight', hebrewDayDate: null, choices: [date, next], sunset, boundary };
}

/**
 * The date to save as day 1. `date` is the date the user typed; with a converted `moment` it is the Hebrew day
 * of that moment. In twilight the app never picks a day: this returns null until the user has chosen one of
 * the two candidates, which blocks saving.
 */
export function resolveDayOne(input: {
  date: string | null;
  moment: MomentInfo | null;
  choice: string | null;
}): string | null {
  const { date, moment, choice } = input;
  if (!moment) return date;
  if (moment.kind === 'twilight') return choice !== null && moment.choices.includes(choice) ? choice : null;
  return moment.hebrewDayDate;
}

/** The instant a wall clock shows 'HH:MM' on a civil date in the location's time zone; null if malformed. */
export function instantOn(date: string, hhmm: string, loc: Loc): Date | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return zonedTime(parts(date), Number(m[1]), Number(m[2]), loc.timeZone);
}

// ---------------------------------------------------------------- rest windows and special days

export type NightInfo = {
  /** Start of the night by the user's boundary setting. */
  from: Date | null;
  sunset: Date | null;
  /** Calendar fact only: the evening starts, or falls inside, a Shabbat / Yom Tov window. */
  restKind: RestKind | null;
  special: 'yomKippur' | 'tishaBav' | null;
};

function specialNight(date: string, israel: boolean): NightInfo['special'] {
  // The evening of `date` begins the Hebrew day of `date + 1`.
  const events = HebrewCalendar.getHolidaysOnDate(new HDate(localNoon(addDays(date, 1))), israel) ?? [];
  for (const e of events) {
    if ((e.getFlags() & flags.MAJOR_FAST) === 0) continue;
    const desc = e.getDesc();
    if (desc === 'Yom Kippur') return 'yomKippur';
    if (desc.startsWith("Tish'a B'Av")) return 'tishaBav';
  }
  return null;
}

/** Facts about the night that starts on the evening of civil date `date`. Information only. */
export function nightInfo(date: string, loc: Loc, b: NightBoundary, rest: RestOpts): NightInfo {
  const noon = noonOn(date, loc);
  const z = getZmanim(noon, loc);
  const windows = getRestWindows(noon, new Date(noon.getTime() + 36 * 3_600_000), loc, rest);
  // The evening is inside a window when the window opened on or before `date` and closes on a later day
  // (a window closes at havdalah, so the evening after the last rest day is not inside it).
  const w = windows.find((x) => civilDay(x.start, loc.timeZone) <= date && date < civilDay(x.end, loc.timeZone));
  return {
    from: boundaryTime(z, b),
    sunset: z.sunset,
    restKind: w ? w.kind : null,
    special: specialNight(date, loc.israel),
  };
}

/** Calendar fact: the daytime of `date` is Shabbat and/or Yom Tov at the location, else null. */
export function restOnDay(date: string, loc: Loc, rest: RestOpts): RestKind | null {
  const noon = noonOn(date, loc);
  const w = getRestWindows(noon, noon, loc, rest).find((x) => x.start <= noon && noon < x.end);
  return w ? w.kind : null;
}

// ---------------------------------------------------------------- reminders

/** A short opaque hash, so notification identifiers say nothing about their meaning. */
export function opaqueId(seed: string): string {
  let h = 5381;
  for (let i = 0; i < seed.length; i++) h = ((h << 5) + h + seed.charCodeAt(i)) | 0;
  return `p${(h >>> 0).toString(36)}`;
}

/** Civil dates on which a reminder rule fires, from the entries' dates. */
export function reminderDates(rule: ReminderRule, entries: Entry[], loc: Loc, rest: RestOpts): string[] {
  const out = new Set<string>();
  for (const entry of entries) {
    const dates = entryDates(entry);
    let target: string | null = null;
    if (rule.kind === 'earliestHefsek') {
      // Once a hefsek date is entered the earliest-day reminder has nothing left to say.
      target = entry.hefsek ? null : dates.earliestHefsek;
    } else if (rule.kind === 'mikvehNight') {
      target = dates.mikvehNight;
    } else if (dates.mikvehNight) {
      const info = nightInfo(dates.mikvehNight, loc, entry.customsSnapshot.nightBoundary, rest);
      if (info.restKind) target = dates.mikvehNight;
    }
    if (target) out.add(addDays(target, -rule.daysBefore));
  }
  return [...out].sort();
}

/**
 * The enabled reminder rules as planner reminders of the neutral `private` kind. Returns
 * nothing when the feature is off, even if stale rules are still stored.
 */
export function privateReminders(
  enabled: boolean,
  rules: ReminderRule[],
  entries: Entry[],
  loc: Loc | null,
  rest: RestOpts,
): Reminder[] {
  if (!enabled || !loc) return [];
  const out: Reminder[] = [];
  for (const rule of rules) {
    if (!rule.enabled) continue;
    const onDates = reminderDates(rule, entries, loc, rest);
    if (onDates.length === 0) continue;
    out.push({
      id: opaqueId(rule.id),
      kind: 'private',
      enabled: true,
      days: [0, 1, 2, 3, 4, 5, 6],
      at: rule.at,
      onDates,
    });
  }
  return out;
}

/** Thin wrapper over the shared planner: it drops anything in Shabbat / Yom Tov windows and quiet hours. */
export function plannedReminders(
  enabled: boolean,
  rules: ReminderRule[],
  entries: Entry[],
  quietHours: { start: string; end: string } | null,
  from: Date,
  days: number,
  loc: Loc,
  rest: RestOpts,
): PlannedNotification[] {
  const reminders = privateReminders(enabled, rules, entries, loc, rest);
  return planNotifications({ reminders, quietHours }, from, days, loc, rest);
}

// ---------------------------------------------------------------- lock

/** True when the app was in the background for longer than the re-lock delay. */
export function shouldRelock(backgroundedAt: number | null, now: number): boolean {
  return backgroundedAt !== null && now - backgroundedAt > RELOCK_AFTER_MS;
}

// ---------------------------------------------------------------- wording rules

/** Words the helper's strings must never contain (spec 2.3). Checked by a content test. */
export const FORBIDDEN_EN = [
  'tamei', 'tahor', 'impure', 'pure', 'unclean', 'clean', 'forbidden', 'permitted', 'must',
  'should', 'allowed', 'late', 'overdue', 'missed', 'safe', 'danger',
];
export const FORBIDDEN_HE = ['טמא', 'טהור', 'אסור', 'מותר', 'חייבת', 'צריכה', 'איחור', 'פספסת'];
