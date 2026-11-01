import { getLeyningForParsha } from '@hebcal/leyning';

import { TANAKH } from '../content/tanakh';

/** A verse of the Torah, by Sefaria book title (e.g. { book: 'Genesis', chapter: 1, verse: 1 }). */
export type VersePos = { book: string; chapter: number; verse: number };

/** A run of verses, both ends included, possibly across chapters of one book. */
export type VerseRange = { book: string; start: { chapter: number; verse: number }; end: { chapter: number; verse: number } };

export type FeedMode = 'continue' | 'parsha';

/** The Five Books of Moses, in order, with their chapter counts. */
export const TORAH_BOOKS = TANAKH.filter((b) => b.section === 'torah');

export const FEED_START: VersePos = { book: 'Genesis', chapter: 1, verse: 1 };

export function isTorahBook(title: string): boolean {
  return TORAH_BOOKS.some((b) => b.title === title);
}

export function isValidVerse(pos: VersePos): boolean {
  const book = TORAH_BOOKS.find((b) => b.title === pos.book);
  return (
    !!book &&
    Number.isInteger(pos.chapter) &&
    pos.chapter >= 1 &&
    pos.chapter <= book.chapters &&
    Number.isInteger(pos.verse) &&
    pos.verse >= 1
  );
}

/** The chapter after this one, into the next book of the Torah; null after Deuteronomy 34. */
export function nextTorahChapter(book: string, chapter: number): { book: string; chapter: number } | null {
  const i = TORAH_BOOKS.findIndex((b) => b.title === book);
  if (i < 0) return null;
  if (chapter < TORAH_BOOKS[i].chapters) return { book, chapter: chapter + 1 };
  const next = TORAH_BOOKS[i + 1];
  return next ? { book: next.title, chapter: 1 } : null;
}

/** The chapter before this one, back into the previous book; null before Genesis 1. */
export function prevTorahChapter(book: string, chapter: number): { book: string; chapter: number } | null {
  const i = TORAH_BOOKS.findIndex((b) => b.title === book);
  if (i < 0) return null;
  if (chapter > 1) return { book, chapter: chapter - 1 };
  const prev = TORAH_BOOKS[i - 1];
  return prev ? { book: prev.title, chapter: prev.chapters } : null;
}

/** Sefaria ref for one verse, e.g. "Genesis 1:1". */
export function verseRef(pos: VersePos): string {
  return `${pos.book} ${pos.chapter}:${pos.verse}`;
}

/** Stable key for a verse, used for list keys and per-verse caches. */
export function verseKey(pos: VersePos): string {
  return `${pos.book}.${pos.chapter}.${pos.verse}`;
}

/**
 * Parses a single-book range such as "Genesis 1:1-6:8" or "Exodus 12:1-20". Null for anything
 * else (several books, a bad ref).
 */
export function parseRange(ref: string): VerseRange | null {
  const m = ref.trim().match(/^(.+?) (\d+):(\d+)-(?:(\d+):)?(\d+)$/);
  if (!m || !isTorahBook(m[1])) return null;
  const start = { chapter: Number(m[2]), verse: Number(m[3]) };
  const end = { chapter: m[4] ? Number(m[4]) : start.chapter, verse: Number(m[5]) };
  if (end.chapter < start.chapter || (end.chapter === start.chapter && end.verse < start.verse)) return null;
  return { book: m[1], start, end };
}

/**
 * The verses read for a week's parsha (or combined parshiot, which hebcal gives as one range), from
 * `@hebcal/leyning`. Null when hebcal doesn't know the name or gives no single range.
 */
export function parshaRange(ids: string[]): VerseRange | null {
  if (!ids.length) return null;
  try {
    const leyning = getLeyningForParsha(ids.length === 1 ? ids[0] : ids);
    return leyning?.summary ? parseRange(leyning.summary) : null;
  } catch {
    return null;
  }
}

export function inRange(range: VerseRange, pos: VersePos): boolean {
  if (pos.book !== range.book) return false;
  const after = pos.chapter > range.start.chapter || (pos.chapter === range.start.chapter && pos.verse >= range.start.verse);
  const before = pos.chapter < range.end.chapter || (pos.chapter === range.end.chapter && pos.verse <= range.end.verse);
  return after && before;
}

/** The chapter numbers a range spans, in order. */
export function rangeChapters(range: VerseRange): number[] {
  const out: number[] = [];
  for (let c = range.start.chapter; c <= range.end.chapter; c++) out.push(c);
  return out;
}

/** Which verses of a chapter (1-based numbers) fall inside a range; all of them without a range. */
export function versesInChapter(book: string, chapter: number, count: number, range: VerseRange | null): number[] {
  const out: number[] = [];
  for (let v = 1; v <= count; v++) if (!range || inRange(range, { book, chapter, verse: v })) out.push(v);
  return out;
}
