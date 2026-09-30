/**
 * Bite-sized reading catalogue. Texts are fetched on demand (Sefaria, or Hebrew Wikisource) and
 * cached by the text store; nothing here is bundled beyond titles and unit lists.
 * Licences and versions: `.work/research/sefaria.md` §B. Versions are always requested
 * explicitly, so only freely licensed text is shown; English is omitted where none is free.
 * Version titles and some refs could not be checked against Sefaria from the build machine;
 * they are listed as `- NOTE: verify` in the task file.
 */
import { gematriya } from '@hebcal/core';

import type { Tradition } from '../lib/daily';
import { numberLabel } from '../lib/tanakh';
import { mishnahBerurahPage, WIKISOURCE_REF_PREFIX } from '../services/wikisource';
import { TANAKH, TANAKH_VERSIONS } from './tanakh';

export type BookUnitKind = 'daf' | 'chapter' | 'siman' | 'section';
export type BookSource = 'sefaria' | 'wikisource';
export type BookVersions = {
  he: string;
  /** Free English version; absent when there is none (Hebrew only). */
  en?: string;
  /** Tried when `he` returns no Hebrew for a unit (free Hebrew split across two versions). */
  heFallback?: string;
};

export type Book = {
  id: string;
  titleEn: string;
  titleHe: string;
  sefariaIndex: string;
  versions: BookVersions;
  unit: BookUnitKind;
  /** Shown only for this tradition; absent means both. */
  tradition?: Tradition;
  source: BookSource;
  /** Talmud: offer the worldwide Daf Yomi schedule. */
  dafYomi?: boolean;
  /** Shulchan Aruch: the Rema's glosses are inline after "הגה" (hidden for Sephardi). */
  remaGlosses?: boolean;
};

/** One fetchable unit of a book (a daf, chapter, siman or section). */
export type BookUnit = {
  ref: string;
  labelEn: string;
  labelHe: string;
  source: BookSource;
  versions: { he?: string; en?: string };
  heFallback?: string;
};

/** Bavli tractates in Daf Yomi order: Sefaria title, Hebrew name, first and last daf. */
export const TALMUD_TRACTATES: readonly { name: string; he: string; first: number; last: number }[] = [
  { name: 'Berakhot', he: 'ברכות', first: 2, last: 64 },
  { name: 'Shabbat', he: 'שבת', first: 2, last: 157 },
  { name: 'Eruvin', he: 'עירובין', first: 2, last: 105 },
  { name: 'Pesachim', he: 'פסחים', first: 2, last: 121 },
  { name: 'Shekalim', he: 'שקלים', first: 2, last: 22 },
  { name: 'Yoma', he: 'יומא', first: 2, last: 88 },
  { name: 'Sukkah', he: 'סוכה', first: 2, last: 56 },
  { name: 'Beitzah', he: 'ביצה', first: 2, last: 40 },
  { name: 'Rosh Hashanah', he: 'ראש השנה', first: 2, last: 35 },
  { name: 'Taanit', he: 'תענית', first: 2, last: 31 },
  { name: 'Megillah', he: 'מגילה', first: 2, last: 32 },
  { name: 'Moed Katan', he: 'מועד קטן', first: 2, last: 29 },
  { name: 'Chagigah', he: 'חגיגה', first: 2, last: 27 },
  { name: 'Yevamot', he: 'יבמות', first: 2, last: 122 },
  { name: 'Ketubot', he: 'כתובות', first: 2, last: 112 },
  { name: 'Nedarim', he: 'נדרים', first: 2, last: 91 },
  { name: 'Nazir', he: 'נזיר', first: 2, last: 66 },
  { name: 'Sotah', he: 'סוטה', first: 2, last: 49 },
  { name: 'Gittin', he: 'גיטין', first: 2, last: 90 },
  { name: 'Kiddushin', he: 'קידושין', first: 2, last: 82 },
  { name: 'Bava Kamma', he: 'בבא קמא', first: 2, last: 119 },
  { name: 'Bava Metzia', he: 'בבא מציעא', first: 2, last: 119 },
  { name: 'Bava Batra', he: 'בבא בתרא', first: 2, last: 176 },
  { name: 'Sanhedrin', he: 'סנהדרין', first: 2, last: 113 },
  { name: 'Makkot', he: 'מכות', first: 2, last: 24 },
  { name: 'Shevuot', he: 'שבועות', first: 2, last: 49 },
  { name: 'Avodah Zarah', he: 'עבודה זרה', first: 2, last: 76 },
  { name: 'Horayot', he: 'הוריות', first: 2, last: 14 },
  { name: 'Zevachim', he: 'זבחים', first: 2, last: 120 },
  { name: 'Menachot', he: 'מנחות', first: 2, last: 110 },
  { name: 'Chullin', he: 'חולין', first: 2, last: 142 },
  { name: 'Bekhorot', he: 'בכורות', first: 2, last: 61 },
  { name: 'Arakhin', he: 'ערכין', first: 2, last: 34 },
  { name: 'Temurah', he: 'תמורה', first: 2, last: 34 },
  { name: 'Keritot', he: 'כריתות', first: 2, last: 28 },
  { name: 'Meilah', he: 'מעילה', first: 2, last: 22 },
  // Kinnim (22–25) and Middot (34–37) are Mishnah only, with no Gemara on Sefaria.
  { name: 'Tamid', he: 'תמיד', first: 25, last: 33 },
  { name: 'Niddah', he: 'נדה', first: 2, last: 73 },
];

export const MB_WIKISOURCE_LAST_SIMAN = 186;

/** The daily bite-sized track through Tanakh (every chapter of the 39 books in order). */
export const TANAKH_BOOK_ID = 'tanakh';

export const BOOKS: readonly Book[] = [
  {
    id: 'talmud',
    titleEn: 'Talmud Bavli',
    titleHe: 'תלמוד בבלי',
    sefariaIndex: 'Berakhot',
    // English only for Berakhot (A. Cohen, 1921, public domain); see bookUnits.
    versions: { he: 'Wikisource Talmud Bavli', en: 'Tractate Berakot by A. Cohen, Cambridge University Press, 1921' },
    unit: 'daf',
    source: 'sefaria',
    dafYomi: true,
  },
  {
    id: 'shulchan-aruch-oc',
    titleEn: 'Shulchan Aruch, Orach Chaim',
    titleHe: 'שולחן ערוך, אורח חיים',
    sefariaIndex: 'Shulchan Arukh, Orach Chayim',
    versions: {
      he: 'Maginei Eretz: Shulchan Aruch Orach Chaim, Lemberg, 1893',
      en: 'Sefaria Community Translation',
    },
    unit: 'siman',
    source: 'sefaria',
    remaGlosses: true,
  },
  {
    id: 'mishnah-berurah',
    titleEn: 'Mishnah Berurah',
    titleHe: 'משנה ברורה',
    sefariaIndex: 'Mishnah Berurah',
    // Simanim 1–186 come from Hebrew Wikisource (CC BY-SA); 187–697 from Sefaria (PD).
    versions: { he: 'On Your Way' },
    unit: 'siman',
    tradition: 'ashkenazi',
    source: 'sefaria',
  },
  {
    id: TANAKH_BOOK_ID,
    titleEn: 'Tanakh',
    titleHe: 'תנ״ך',
    sefariaIndex: 'Genesis',
    versions: { ...TANAKH_VERSIONS },
    unit: 'chapter',
    source: 'sefaria',
  },
];

export function findBook(id: string): Book | undefined {
  return BOOKS.find((b) => b.id === id);
}

/** Books shown for a tradition (those without a tradition are shown for both). */
export function booksFor(tradition: Tradition): Book[] {
  return BOOKS.filter((b) => !b.tradition || b.tradition === tradition);
}

const heNum = (n: number) => gematriya(n);

function sefariaUnit(
  book: Book,
  ref: string,
  labelEn: string,
  labelHe: string,
  /** Free English version for this unit; undefined means Hebrew only. */
  en: string | undefined,
): BookUnit {
  return {
    ref,
    labelEn,
    labelHe,
    source: 'sefaria',
    versions: { he: book.versions.he, en },
    heFallback: book.versions.heFallback,
  };
}

function simanUnits(book: Book, count: number, titleEn: string, titleHe: string): BookUnit[] {
  return Array.from({ length: count }, (_, i) =>
    sefariaUnit(book, `${book.sefariaIndex} ${i + 1}`, `${titleEn} ${i + 1}`, `${titleHe} ${heNum(i + 1)}`, book.versions.en),
  );
}

function buildUnits(book: Book): BookUnit[] {
  switch (book.id) {
    case 'talmud':
      return TALMUD_TRACTATES.flatMap((t) =>
        Array.from({ length: t.last - t.first + 1 }, (_, i) => {
          const daf = t.first + i;
          return sefariaUnit(
            book,
            `${t.name} ${daf}a-${daf}b`,
            `${t.name} ${daf}`,
            `${t.he} ${heNum(daf)}`,
            t.name === 'Berakhot' ? book.versions.en : undefined,
          );
        }),
      );
    case TANAKH_BOOK_ID:
      return TANAKH.flatMap((b) =>
        Array.from({ length: b.chapters }, (_, i) =>
          sefariaUnit(book, `${b.title} ${i + 1}`, `${b.title} ${i + 1}`, `${b.he} ${numberLabel(i + 1, true)}`, book.versions.en),
        ),
      );
    case 'shulchan-aruch-oc':
      return simanUnits(book, 697, 'Orach Chaim', 'אורח חיים');
    case 'mishnah-berurah':
      return simanUnits(book, 697, 'Mishnah Berurah', 'משנה ברורה').map((u, i) =>
        i + 1 <= MB_WIKISOURCE_LAST_SIMAN
          ? {
              ...u,
              ref: `${WIKISOURCE_REF_PREFIX}${mishnahBerurahPage(i + 1)}`,
              source: 'wikisource' as const,
              versions: {},
              heFallback: undefined,
            }
          : u,
      );
    default:
      return [];
  }
}

const unitCache = new Map<string, BookUnit[]>();

/** The book's units in reading order (built once per book). */
export function bookUnits(book: Book): BookUnit[] {
  let units = unitCache.get(book.id);
  if (!units) {
    units = buildUnits(book);
    unitCache.set(book.id, units);
  }
  return units;
}

/** Tanakh versions for the weekly Torah portion (Hebrew CC BY-SA, English JPS 1917, PD). */
export const TORAH_VERSIONS = TANAKH_VERSIONS;

export const PARSHA_BOOK_ID = 'parsha';

/** A one-unit book for reading a Torah portion ref (e.g. "Exodus 18:1-20:23") in the reader. */
export function parshaBook(ref: string): { book: Book; units: BookUnit[] } {
  const book: Book = {
    id: PARSHA_BOOK_ID,
    titleEn: 'Torah portion',
    titleHe: 'פרשת השבוע',
    sefariaIndex: ref.replace(/ \d.*$/, ''),
    versions: { ...TORAH_VERSIONS },
    unit: 'chapter',
    source: 'sefaria',
  };
  return { book, units: [sefariaUnit(book, ref, ref, ref, TORAH_VERSIONS.en)] };
}
