/** Weekly parsha: which parsha(s) this week, and their bundled recap content. No React. */
import { HDate, HebrewCalendar, parshiot } from '@hebcal/core';
import { getLeyningOnDate, type Leyning } from '@hebcal/leyning';

import holidayReadingsJson from '@/content/holidayReadings.json';

import { getHebrewDate, type Lang } from './calendar';
import { getHoliday, holidayIdFor } from './holidays';

export type ParshaTheme = { en: string; he: string };

export type ParshaContent = {
  /** The @hebcal/core parsha name, e.g. "Lech-Lecha". */
  id: string;
  titleEn: string;
  titleHe: string;
  recapEn: string;
  recapHe: string;
  themes: ParshaTheme[];
  /** A discussion question for the couple. */
  questionEn: string;
  questionHe: string;
  /** Sefaria-style references, e.g. "Genesis 1:1-6:8". Reading starts at the first. */
  refs: string[];
};

/** All 54 parshiot in Torah order, named as @hebcal/core names them. */
export const PARSHA_IDS: readonly string[] = parshiot;

// Static requires so Metro bundles each file, but only a requested file is evaluated.
const LOADERS: Record<string, () => unknown> = {
  Bereshit: () => require('../content/parsha/bereshit.json'),
  Noach: () => require('../content/parsha/noach.json'),
  'Lech-Lecha': () => require('../content/parsha/lech-lecha.json'),
  Vayera: () => require('../content/parsha/vayera.json'),
  'Chayei Sara': () => require('../content/parsha/chayei-sara.json'),
  Toldot: () => require('../content/parsha/toldot.json'),
  Vayetzei: () => require('../content/parsha/vayetzei.json'),
  Vayishlach: () => require('../content/parsha/vayishlach.json'),
  Vayeshev: () => require('../content/parsha/vayeshev.json'),
  Miketz: () => require('../content/parsha/miketz.json'),
  Vayigash: () => require('../content/parsha/vayigash.json'),
  Vayechi: () => require('../content/parsha/vayechi.json'),
  Shemot: () => require('../content/parsha/shemot.json'),
  Vaera: () => require('../content/parsha/vaera.json'),
  Bo: () => require('../content/parsha/bo.json'),
  Beshalach: () => require('../content/parsha/beshalach.json'),
  Yitro: () => require('../content/parsha/yitro.json'),
  Mishpatim: () => require('../content/parsha/mishpatim.json'),
  Terumah: () => require('../content/parsha/terumah.json'),
  Tetzaveh: () => require('../content/parsha/tetzaveh.json'),
  'Ki Tisa': () => require('../content/parsha/ki-tisa.json'),
  Vayakhel: () => require('../content/parsha/vayakhel.json'),
  Pekudei: () => require('../content/parsha/pekudei.json'),
  Vayikra: () => require('../content/parsha/vayikra.json'),
  Tzav: () => require('../content/parsha/tzav.json'),
  Shmini: () => require('../content/parsha/shmini.json'),
  Tazria: () => require('../content/parsha/tazria.json'),
  Metzora: () => require('../content/parsha/metzora.json'),
  'Achrei Mot': () => require('../content/parsha/achrei-mot.json'),
  Kedoshim: () => require('../content/parsha/kedoshim.json'),
  Emor: () => require('../content/parsha/emor.json'),
  Behar: () => require('../content/parsha/behar.json'),
  Bechukotai: () => require('../content/parsha/bechukotai.json'),
  Bamidbar: () => require('../content/parsha/bamidbar.json'),
  Nasso: () => require('../content/parsha/nasso.json'),
  "Beha'alotcha": () => require('../content/parsha/behaalotcha.json'),
  "Sh'lach": () => require('../content/parsha/shlach.json'),
  Korach: () => require('../content/parsha/korach.json'),
  Chukat: () => require('../content/parsha/chukat.json'),
  Balak: () => require('../content/parsha/balak.json'),
  Pinchas: () => require('../content/parsha/pinchas.json'),
  Matot: () => require('../content/parsha/matot.json'),
  Masei: () => require('../content/parsha/masei.json'),
  Devarim: () => require('../content/parsha/devarim.json'),
  Vaetchanan: () => require('../content/parsha/vaetchanan.json'),
  Eikev: () => require('../content/parsha/eikev.json'),
  "Re'eh": () => require('../content/parsha/reeh.json'),
  Shoftim: () => require('../content/parsha/shoftim.json'),
  'Ki Teitzei': () => require('../content/parsha/ki-teitzei.json'),
  'Ki Tavo': () => require('../content/parsha/ki-tavo.json'),
  Nitzavim: () => require('../content/parsha/nitzavim.json'),
  Vayeilech: () => require('../content/parsha/vayeilech.json'),
  "Ha'azinu": () => require('../content/parsha/haazinu.json'),
  'Vezot Haberakhah': () => require('../content/parsha/vezot-haberakhah.json'),
};

const cache = new Map<string, ParshaContent>();

/** Recap content for one parsha, loaded on first use. Null for an unknown id. */
export function loadParsha(id: string): ParshaContent | null {
  const hit = cache.get(id);
  if (hit) return hit;
  const load = LOADERS[id];
  if (!load) return null;
  const content = load() as ParshaContent;
  cache.set(id, content);
  return content;
}

/** The Torah reading of the holiday that replaces the weekly parsha on a Shabbat. */
export type HolidayReading = {
  /** Holidays-guide id, e.g. "sukkot". */
  holidayId: string;
  /** Sefaria-style refs in reading order, the last usually the maftir. Empty if not known. */
  refs: string[];
};

export type ParshaWeek = {
  /** Parsha ids read on this week's Shabbat: one, two when combined, none on a holiday. */
  ids: string[];
  /** True when a holiday reading replaces the weekly parsha. */
  holiday: boolean;
  /** Which holiday it is and what is read; null on an ordinary week (or an unrecognised chag). */
  reading: HolidayReading | null;
  /** Sunday and Shabbat of the week that ends with that Shabbat. */
  start: Date;
  end: Date;
};

/** Holidays that can replace the weekly parsha on Shabbat. */
const CHAG_IDS = new Set(['rosh-hashana', 'yom-kippur', 'sukkot', 'pesach', 'shavuot']);

/** The Torah passages hebcal's leyning lists for `date`, without the megillah read that day. */
function torahRefs(date: HDate, israel: boolean): string[] {
  // A Shabbat or holiday result always has the full-reading fields.
  const leyning = getLeyningOnDate(date, israel) as Leyning | undefined;
  if (!leyning?.summary) return [];
  const megillahBooks = Object.values(leyning.megillah ?? {}).map((a) => a.k);
  return leyning.summary
    .split('; ')
    .filter((part) => !megillahBooks.some((book) => part.startsWith(`${book} `)));
}

/** The chag on `shabbat` and what is read, from hebcal's holiday events. Null if none is found. */
function chagReading(shabbat: HDate, israel: boolean): HolidayReading | null {
  for (const event of HebrewCalendar.getHolidaysOnDate(shabbat, israel) ?? []) {
    const holidayId = holidayIdFor(event.getDesc());
    if (holidayId && CHAG_IDS.has(holidayId)) return { holidayId, refs: torahRefs(shabbat, israel) };
  }
  return null;
}

/** The week (Sunday to Shabbat) ending on the Shabbat on or after `date`, and its parsha(s). */
export function getParshaWeek(date: Date, israel: boolean): ParshaWeek {
  const shabbat = new HDate(date).onOrAfter(6);
  const result = HebrewCalendar.getSedra(shabbat.getFullYear(), israel).lookup(shabbat);
  return {
    ids: result.chag ? [] : [...result.parsha],
    holiday: result.chag,
    reading: result.chag ? chagReading(shabbat, israel) : null,
    start: shabbat.subtract(6, 'd').greg(),
    end: shabbat.greg(),
  };
}

type HolidayReadingSummary = { ref: string; summaryEn: string; summaryHe: string; source: string };

const readingSummaries = holidayReadingsJson as HolidayReadingSummary[];

/**
 * What a holiday's Torah reading is about, in `lang`. Matched on the first passage read.
 * Falls back to the holiday's own blurb when the passage has no summary, and to null when
 * the holiday is not in the guide either.
 */
export function holidayReadingSummary(reading: HolidayReading, lang: Lang): string | null {
  const hit = readingSummaries.find((s) => s.ref === reading.refs[0]);
  if (hit) return lang === 'he' ? hit.summaryHe : hit.summaryEn;
  const holiday = getHoliday(reading.holidayId, 'ashkenazi');
  if (!holiday) return null;
  return lang === 'he' ? holiday.blurbHe : holiday.blurbEn;
}

/** A holiday reading's refs for display, e.g. "Exodus 12:21–51 · Numbers 28:16–25". */
export function formatReadingRefs(reading: HolidayReading, lang: Lang): string {
  return reading.refs.map((ref) => formatRef(ref, lang)).join(' · ');
}

/** Hebrew date range of the week, e.g. "12 Tishrei 5787 – 18 Tishrei 5787". */
export function formatWeekRange(week: ParshaWeek, lang: Lang): string {
  return `${getHebrewDate(week.start, lang)} – ${getHebrewDate(week.end, lang)}`;
}

const BOOKS_HE: Record<string, string> = {
  Genesis: 'בראשית',
  Exodus: 'שמות',
  Leviticus: 'ויקרא',
  Numbers: 'במדבר',
  Deuteronomy: 'דברים',
};

/** A Sefaria-style ref for display: Hebrew book name when `lang` is he, and an en dash. */
export function formatRef(ref: string, lang: Lang): string {
  const m = /^(\S+) (.+)$/.exec(ref);
  if (!m) return ref;
  const book = lang === 'he' ? (BOOKS_HE[m[1]] ?? m[1]) : m[1];
  return `${book} ${m[2].replace('-', '–')}`;
}
