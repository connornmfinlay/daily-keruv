// Sefirat HaOmer: which night to count, the count sentence in Hebrew and English, and the
// key dates of the season. Calculated on-device with @hebcal/core; no React imports.
import { HDate, months } from '@hebcal/core';

import { dayIn, getZmanim, Loc } from './calendar';
import { isInRestWindow, RestOpts } from './shabbat';

export type OmerTradition = 'ashkenazi' | 'sephardi';
export type OmerLang = 'en' | 'he';

/** The Omer is counted on 49 nights, from the second night of Pesach to the eve of Shavuot. */
export const OMER_NIGHTS = 49;

export type OmerCount = {
  /** 1..49, the number said in the count. */
  night: number;
  weeks: number;
  /** Days beyond the full weeks (0..6). */
  days: number;
  /** Hebrew year, to tell one Omer season from the next. */
  year: number;
};

/** The count in effect at a moment, and whether nightfall (tzeit) has already begun it. */
export type OmerStatus = OmerCount & {
  /** True from tzeit on: the count for tonight has begun. False during the day after it. */
  afterTzeit: boolean;
  tzeit: Date | null;
};

function countFor(night: number, year: number): OmerCount {
  return { night, weeks: Math.floor(night / 7), days: night % 7, year };
}

/** Omer day (1..49) of the Hebrew date `hd`, whose daytime is that day of the Omer; else null. */
function omerDayOf(hd: HDate): number | null {
  const first = new HDate(16, months.NISAN, hd.getFullYear());
  const n = hd.abs() - first.abs() + 1;
  return n >= 1 && n <= OMER_NIGHTS ? n : null;
}

/**
 * The count said on the evening that begins after the civil day `day` (a Date on that day):
 * the evening of 15 Nisan starts night 1 (16 Nisan), the evening of 4 Sivan starts night 49.
 * Null outside the Omer.
 */
export function omerCountOnEvening(day: Date): OmerCount | null {
  const tomorrow = new HDate(day).next();
  const night = omerDayOf(tomorrow);
  return night === null ? null : countFor(night, tomorrow.getFullYear());
}

/**
 * The count in effect at `now` for the location. From tzeit until the next tzeit it is the
 * count of the night that began at tzeit; before tzeit it is still yesterday night's count
 * (which can be said in the day without a blessing if it was missed). Null outside the Omer.
 */
export function getOmerStatus(now: Date, loc: Loc): OmerStatus | null {
  const day = dayIn(now, loc.timeZone);
  const tzeit = getZmanim(now, loc).tzeit;
  const afterTzeit = tzeit !== null && now >= tzeit;
  if (afterTzeit) {
    const c = omerCountOnEvening(day);
    return c && { ...c, afterTzeit, tzeit };
  }
  const hd = new HDate(day);
  const night = omerDayOf(hd);
  return night === null ? null : { ...countFor(night, hd.getFullYear()), afterTzeit, tzeit };
}

/**
 * True when tonight's count falls in Shabbat or Yom Tov (the rest window covers tzeit), so it
 * is said from a printed siddur rather than the app. In the diaspora this includes night 1.
 */
export function omerTonightIsRest(now: Date, loc: Loc, opts: RestOpts): boolean {
  const tzeit = getZmanim(now, loc).tzeit;
  return tzeit !== null && isInRestWindow(tzeit, loc, opts) !== null;
}

export type OmerDates = {
  /** Civil day whose evening starts night 1 (15 Nisan). */
  firstEvening: Date;
  /** Civil day whose evening starts night 49 (4 Sivan). */
  lastEvening: Date;
  /** Civil day of Lag BaOmer (18 Iyar, day 33 of the Omer). */
  lagBaOmer: Date;
  /** Civil day of Rosh Chodesh Iyar (1 Iyar). */
  roshChodeshIyar: Date;
  /** Civil day of 3 Sivan, the first of the three days of preparation before Shavuot. */
  threeSivan: Date;
  /** Civil day of Shavuot (6 Sivan; the first day, also in the diaspora). */
  shavuot: Date;
};

/** Key dates of the Omer in Hebrew year `year` (each a Date at noon on that civil day). */
export function getOmerDates(year: number): OmerDates {
  const g = (d: number, m: number) => new HDate(d, m, year).greg();
  return {
    firstEvening: g(15, months.NISAN),
    lastEvening: g(4, months.SIVAN),
    lagBaOmer: g(18, months.IYYAR),
    roshChodeshIyar: g(1, months.IYYAR),
    threeSivan: g(3, months.SIVAN),
    shavuot: g(6, months.SIVAN),
  };
}

/**
 * Dates of the Omer season in progress or, once it is over, of the next one. The season
 * runs from the evening of 15 Nisan to the evening of 4 Sivan (the last count).
 */
export function currentOrNextOmerDates(day: Date): OmerDates {
  const startOfDay = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const year = new HDate(day).getFullYear();
  const dates = getOmerDates(year);
  const last = new Date(dates.lastEvening.getFullYear(), dates.lastEvening.getMonth(), dates.lastEvening.getDate() + 1);
  return startOfDay < last ? dates : getOmerDates(year + 1);
}

/** Key of one counted night in the on-device record, e.g. '5786-12'. */
export function omerKey(year: number, night: number): string {
  return `${year}-${night}`;
}

/** The nights (1..49) recorded as counted in Hebrew year `year`, ascending. */
export function countedNights(counted: Record<string, true>, year: number): number[] {
  const out: number[] = [];
  for (let n = 1; n <= OMER_NIGHTS; n++) if (counted[omerKey(year, n)]) out.push(n);
  return out;
}

// Hebrew number words for counting masculine nouns (yom / yamim), with nikud.
const HE_UNITS = ['', 'אֶחָד', 'שְׁנַיִם', 'שְׁלֹשָׁה', 'אַרְבָּעָה', 'חֲמִשָּׁה', 'שִׁשָּׁה', 'שִׁבְעָה', 'שְׁמוֹנָה', 'תִּשְׁעָה'];
const HE_TEEN_UNITS = ['', 'אַחַד', 'שְׁנֵים', 'שְׁלֹשָׁה', 'אַרְבָּעָה', 'חֲמִשָּׁה', 'שִׁשָּׁה', 'שִׁבְעָה', 'שְׁמוֹנָה', 'תִּשְׁעָה'];
const HE_TENS = ['', 'עֲשָׂרָה', 'עֶשְׂרִים', 'שְׁלֹשִׁים', 'אַרְבָּעִים'];

/** Hebrew phrase for `n` days, e.g. 1 "יוֹם אֶחָד", 2 "שְׁנֵי יָמִים", 12 "שְׁנֵים עָשָׂר יוֹם". */
function heDays(n: number): string {
  if (n === 1) return 'יוֹם אֶחָד';
  if (n === 2) return 'שְׁנֵי יָמִים';
  if (n < 10) return `${HE_UNITS[n]} יָמִים`;
  if (n === 10) return 'עֲשָׂרָה יָמִים';
  if (n < 20) return `${HE_TEEN_UNITS[n - 10]} עָשָׂר יוֹם`;
  const tens = Math.floor(n / 10);
  const unit = n % 10;
  return unit === 0 ? `${HE_TENS[tens]} יוֹם` : `${HE_UNITS[unit]} וְ${HE_TENS[tens]} יוֹם`;
}

function heWeeks(w: number): string {
  if (w === 1) return 'שָׁבוּעַ אֶחָד';
  return `${w === 2 ? 'שְׁנֵי' : HE_UNITS[w]} שָׁבוּעוֹת`;
}

function heLeftoverDays(d: number): string {
  if (d === 1) return 'וְיוֹם אֶחָד';
  return `${d === 2 ? 'וּשְׁנֵי' : `וּ${HE_UNITS[d]}`} יָמִים`;
}

const enUnit = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The count sentence, e.g. "Today is 8 days, which is 1 week and 1 day, of the Omer." Hebrew
 * follows the customary wording (checked against Sefaria's siddurim, task 091): "בָּעֹמֶר" at the end
 * (Siddur Ashkenaz), or "לָעֹמֶר" right after the days, before the weeks (Siddur Edot HaMizrach).
 */
export function omerCountText(
  night: number,
  lang: OmerLang,
  tradition: OmerTradition = 'ashkenazi',
): string {
  const { weeks, days } = countFor(night, 0);
  if (lang === 'en') {
    const total = enUnit(night, 'day', 'days');
    if (weeks === 0) return `Today is ${total} of the Omer.`;
    const w = enUnit(weeks, 'week', 'weeks');
    const rest = days === 0 ? w : `${w} and ${enUnit(days, 'day', 'days')}`;
    return `Today is ${total}, which is ${rest}, of the Omer.`;
  }
  const sephardi = tradition === 'sephardi';
  const omer = sephardi ? 'לָעֹמֶר' : 'בָּעֹמֶר';
  if (weeks === 0) return `הַיּוֹם ${heDays(night)} ${omer}.`;
  const rest = days === 0 ? heWeeks(weeks) : `${heWeeks(weeks)} ${heLeftoverDays(days)}`;
  if (sephardi) return `הַיּוֹם ${heDays(night)} ${omer}, שֶׁהֵם ${rest}.`;
  return `הַיּוֹם ${heDays(night)}, שֶׁהֵם ${rest} ${omer}.`;
}
