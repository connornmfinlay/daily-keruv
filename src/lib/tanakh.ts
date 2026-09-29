import { gematriya } from '@hebcal/core';

import { TANAKH, type TanakhBook, type TanakhSection } from '../content/tanakh';

/** A chapter of a Tanakh book, by Sefaria title (e.g. { book: 'Genesis', chapter: 1 }). */
export type ChapterPos = { book: string; chapter: number };

/** Chapters read per book title (sorted, unique). */
export type ReadChapters = Record<string, number[]>;

export function findTanakhBook(title: string): TanakhBook | undefined {
  return TANAKH.find((b) => b.title === title);
}

export function sectionOf(title: string): TanakhSection | undefined {
  return findTanakhBook(title)?.section;
}

export function booksInSection(section: TanakhSection): TanakhBook[] {
  return TANAKH.filter((b) => b.section === section);
}

/** Sefaria ref for a chapter, e.g. "I Samuel 3". */
export function chapterRef(pos: ChapterPos): string {
  return `${pos.book} ${pos.chapter}`;
}

/** Id used to award reading XP once per chapter. */
export function chapterXpId(pos: ChapterPos): string {
  return `tanakh:${pos.book}:${pos.chapter}`;
}

export function isValidChapter(pos: ChapterPos): boolean {
  const book = findTanakhBook(pos.book);
  return !!book && Number.isInteger(pos.chapter) && pos.chapter >= 1 && pos.chapter <= book.chapters;
}

/** The following chapter, continuing into the next book; null after II Chronicles' last. */
export function nextChapter(pos: ChapterPos): ChapterPos | null {
  const i = TANAKH.findIndex((b) => b.title === pos.book);
  if (i < 0) return null;
  if (pos.chapter < TANAKH[i].chapters) return { book: pos.book, chapter: pos.chapter + 1 };
  const next = TANAKH[i + 1];
  return next ? { book: next.title, chapter: 1 } : null;
}

/** The preceding chapter, going back into the previous book's last chapter; null before Genesis 1. */
export function prevChapter(pos: ChapterPos): ChapterPos | null {
  const i = TANAKH.findIndex((b) => b.title === pos.book);
  if (i < 0) return null;
  if (pos.chapter > 1) return { book: pos.book, chapter: pos.chapter - 1 };
  const prev = TANAKH[i - 1];
  return prev ? { book: prev.title, chapter: prev.chapters } : null;
}

/**
 * The chapter at a unit index of the daily Tanakh track (every chapter of the 39 books in
 * order, index 0 = Genesis 1); null when out of range.
 */
export function chapterAtTrackIndex(index: number): ChapterPos | null {
  if (!Number.isInteger(index) || index < 0) return null;
  let rest = index;
  for (const b of TANAKH) {
    if (rest < b.chapters) return { book: b.title, chapter: rest + 1 };
    rest -= b.chapters;
  }
  return null;
}

/** Fraction (0..1) of a book's chapters read. */
export function bookProgress(read: ReadChapters, title: string): number {
  const book = findTanakhBook(title);
  if (!book) return 0;
  return Math.min(1, (read[title]?.length ?? 0) / book.chapters);
}

/** Adds a chapter to the read list; returns the same object when it was already there. */
export function addReadChapter(read: ReadChapters, pos: ChapterPos): ReadChapters {
  const list = read[pos.book] ?? [];
  if (list.includes(pos.chapter)) return read;
  return { ...read, [pos.book]: [...list, pos.chapter].sort((a, b) => a - b) };
}

/** A chapter or verse number: Hebrew letters (gematriya, no geresh) in Hebrew, digits in English. */
export function numberLabel(n: number, he: boolean): string {
  return he ? gematriya(n).replace(/[׳״'"]/g, '') : String(n);
}
