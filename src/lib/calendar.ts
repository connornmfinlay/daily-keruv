// Zmanim, Hebrew date and weekly parsha, calculated on-device with @hebcal/core.
// Pure TypeScript: no React imports.
import { GeoLocation, HDate, HebrewCalendar, Locale, Zmanim } from '@hebcal/core';

export type Lang = 'en' | 'he';

export type Loc = {
  latitude: number;
  longitude: number;
  timeZone: string;
  elevation?: number;
  israel: boolean;
  name?: string;
};

export const ZMAN_KEYS = [
  'alotHaShachar',
  'misheyakir',
  'sunrise',
  'sofZmanShmaGRA',
  'sofZmanShmaMGA',
  'sofZmanTfillaGRA',
  'chatzot',
  'minchaGedola',
  'minchaKetana',
  'plagHaMincha',
  'sunset',
  'tzeit',
] as const;

export type ZmanKey = (typeof ZMAN_KEYS)[number];

export type Prayer = 'shacharit' | 'mincha' | 'maariv';

export type NextPrayer = { prayer: Prayer; startsAt: Date; endsAt: Date | null };

const HE_LOCALE = 'he-x-NoNikud';
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The civil calendar day of `date` in `timeZone`, returned as a Date at local noon
 * (hebcal only reads the year/month/day of the Date it is given).
 */
export function dayIn(date: Date, timeZone: string): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(get('year'), get('month') - 1, get('day'), 12);
}

/** Invalid or throwing results (e.g. no sunrise near the poles) become null. */
function safe(fn: () => Date): Date | null {
  try {
    const d = fn();
    return Number.isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

function civilKey(date: Date, timeZone: string): string {
  const d = dayIn(date, timeZone);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * hebcal computes a solar day from the location's longitude, so where the zone is far from
 * the longitude's natural offset (e.g. Kiritimati, UTC+14 at 157 W) the whole day can land on
 * the neighbouring civil day. Work out the shift in whole days from chatzot (midday is always on
 * its own civil day) and apply it to every zman, so a late tzeit or an early alot keeps its place.
 */
function dayShift(chatzot: Date | null, day: Date, timeZone: string): number {
  if (!chatzot) return 0;
  const want = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
  for (const k of [0, -1, 1]) {
    if (civilKey(new Date(chatzot.getTime() + k * DAY_MS), timeZone) === want) return k * DAY_MS;
  }
  return 0;
}

function zmanimForDay(day: Date, loc: Loc): Record<ZmanKey, Date | null> {
  const raw = rawZmanimForDay(day, loc);
  const shift = dayShift(raw.chatzot, day, loc.timeZone);
  if (!shift) return raw;
  const out = {} as Record<ZmanKey, Date | null>;
  for (const k of ZMAN_KEYS) out[k] = raw[k] && new Date(raw[k].getTime() + shift);
  return out;
}

function rawZmanimForDay(day: Date, loc: Loc): Record<ZmanKey, Date | null> {
  const elevation = loc.elevation ?? 0;
  const gloc = new GeoLocation(
    loc.name ?? null,
    loc.latitude,
    loc.longitude,
    elevation,
    loc.timeZone,
  );
  const z = new Zmanim(gloc, day, elevation > 0);
  return {
    alotHaShachar: safe(() => z.alotHaShachar()),
    misheyakir: safe(() => z.misheyakir()),
    sunrise: safe(() => z.sunrise()),
    sofZmanShmaGRA: safe(() => z.sofZmanShma()),
    sofZmanShmaMGA: safe(() => z.sofZmanShmaMGA()),
    sofZmanTfillaGRA: safe(() => z.sofZmanTfilla()),
    chatzot: safe(() => z.chatzot()),
    minchaGedola: safe(() => z.minchaGedola()),
    minchaKetana: safe(() => z.minchaKetana()),
    plagHaMincha: safe(() => z.plagHaMincha()),
    sunset: safe(() => z.sunset()),
    tzeit: safe(() => z.tzeit(8.5)),
  };
}

/**
 * Zmanim for the civil day that contains `date` at the location (in `loc.timeZone`).
 * Sunrise/sunset-based times use the elevation when one is given.
 */
export function getZmanim(date: Date, loc: Loc): Record<ZmanKey, Date | null> {
  return zmanimForDay(dayIn(date, loc.timeZone), loc);
}

/** Hebrew date of the device-local civil day of `date`, e.g. "5 Tishrei 5787" or "ה׳ תשרי תשפ״ז". */
export function getHebrewDate(date: Date, lang: Lang): string {
  const hd = new HDate(date);
  if (lang === 'he') return hd.renderGematriya(true);
  return `${hd.getDate()} ${hd.getMonthName()} ${hd.getFullYear()}`;
}

/**
 * Hebrew date shown to the user "now": after local sunset at `loc` it is the next Hebrew day.
 * Without a location, or with no sunset (polar), the civil day is kept.
 */
export function hebrewDateFor(now: Date, lang: Lang, loc?: Loc | null): string {
  const day = loc ? dayIn(now, loc.timeZone) : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const sunset = loc ? zmanimForDay(day, loc).sunset : null;
  if (sunset && now.getTime() >= sunset.getTime()) {
    return getHebrewDate(new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 12), lang);
  }
  return getHebrewDate(day, lang);
}

/**
 * The parsha read on the upcoming Shabbat (or today, if `date` is Shabbat).
 * `name` is in `lang`; `nameHe` is always Hebrew. Null when a holiday reading replaces it.
 */
export function getParsha(
  date: Date,
  israel: boolean,
  lang: Lang,
): { name: string; nameHe: string } | null {
  const shabbat = new HDate(date).onOrAfter(6);
  const result = HebrewCalendar.getSedra(shabbat.getFullYear(), israel).lookup(shabbat);
  if (result.chag) return null;
  const en = result.parsha.join('-');
  const nameHe = result.parsha.map((p) => Locale.gettext(p, HE_LOCALE)).join('־');
  return { name: lang === 'he' ? nameHe : en, nameHe };
}

/**
 * The current prayer if `now` is inside its window, else the next one.
 * Windows: Shacharit sunrise → sofZmanTfillaGRA, Mincha minchaGedola → sunset,
 * Maariv tzeit → next day's alot. Start is inclusive, end exclusive.
 * Returns null only if no window can be calculated (e.g. polar day or night).
 */
export function getNextPrayer(now: Date, loc: Loc): NextPrayer | null {
  const today = dayIn(now, loc.timeZone);
  const days = [-1, 0, 1, 2].map((offset) =>
    zmanimForDay(new Date(today.getTime() + offset * DAY_MS), loc),
  );
  const windows: { prayer: Prayer; start: Date | null; end: Date | null }[] = [];
  for (let i = 0; i < days.length - 1; i++) {
    const z = days[i];
    windows.push(
      { prayer: 'shacharit', start: z.sunrise, end: z.sofZmanTfillaGRA },
      { prayer: 'mincha', start: z.minchaGedola, end: z.sunset },
      { prayer: 'maariv', start: z.tzeit, end: days[i + 1].alotHaShachar },
    );
  }
  const t = now.getTime();
  for (const { prayer, start, end } of windows) {
    if (!start) continue;
    const upcoming = t < start.getTime();
    const current = !upcoming && end !== null && t < end.getTime();
    if (upcoming || current) return { prayer, startsAt: start, endsAt: end };
  }
  // Only reachable where the sun does not rise or set (polar regions).
  return null;
}
