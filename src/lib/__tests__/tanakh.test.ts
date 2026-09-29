import { TANAKH } from '../../content/tanakh';
import {
  addReadChapter,
  bookProgress,
  chapterAtTrackIndex,
  booksInSection,
  chapterRef,
  chapterXpId,
  isValidChapter,
  nextChapter,
  numberLabel,
  prevChapter,
  sectionOf,
} from '../tanakh';

describe('Tanakh catalogue', () => {
  it('has 39 books: 5 Torah, 21 Nevi\'im, 13 Ketuvim, in order', () => {
    expect(TANAKH).toHaveLength(39);
    expect(booksInSection('torah').map((b) => b.title)).toEqual([
      'Genesis',
      'Exodus',
      'Leviticus',
      'Numbers',
      'Deuteronomy',
    ]);
    expect(booksInSection('neviim')).toHaveLength(21);
    expect(booksInSection('ketuvim')).toHaveLength(13);
    expect(TANAKH[5].title).toBe('Joshua');
    expect(TANAKH[25].title).toBe('Malachi');
    expect(TANAKH[26].title).toBe('Psalms');
    expect(TANAKH[38]).toMatchObject({ title: 'II Chronicles', he: 'דברי הימים ב', chapters: 36 });
    expect(TANAKH.reduce((n, b) => n + b.chapters, 0)).toBe(929);
  });

  it('knows the section of a book', () => {
    expect(sectionOf('Exodus')).toBe('torah');
    expect(sectionOf('Jonah')).toBe('neviim');
    expect(sectionOf('Ruth')).toBe('ketuvim');
    expect(sectionOf('Tobit')).toBeUndefined();
  });
});

describe('chapter navigation', () => {
  it('moves within a book', () => {
    expect(nextChapter({ book: 'Genesis', chapter: 1 })).toEqual({ book: 'Genesis', chapter: 2 });
    expect(prevChapter({ book: 'Genesis', chapter: 2 })).toEqual({ book: 'Genesis', chapter: 1 });
  });

  it('crosses book and section boundaries', () => {
    expect(nextChapter({ book: 'Genesis', chapter: 50 })).toEqual({ book: 'Exodus', chapter: 1 });
    expect(prevChapter({ book: 'Exodus', chapter: 1 })).toEqual({ book: 'Genesis', chapter: 50 });
    expect(nextChapter({ book: 'Malachi', chapter: 3 })).toEqual({ book: 'Psalms', chapter: 1 });
    expect(prevChapter({ book: 'Psalms', chapter: 1 })).toEqual({ book: 'Malachi', chapter: 3 });
    expect(nextChapter({ book: 'Obadiah', chapter: 1 })).toEqual({ book: 'Jonah', chapter: 1 });
  });

  it('stops at the ends and on unknown books', () => {
    expect(prevChapter({ book: 'Genesis', chapter: 1 })).toBeNull();
    expect(nextChapter({ book: 'II Chronicles', chapter: 36 })).toBeNull();
    expect(nextChapter({ book: 'Tobit', chapter: 1 })).toBeNull();
  });

  it('validates chapters and builds refs', () => {
    expect(isValidChapter({ book: 'Ruth', chapter: 4 })).toBe(true);
    expect(isValidChapter({ book: 'Ruth', chapter: 5 })).toBe(false);
    expect(isValidChapter({ book: 'Ruth', chapter: 0 })).toBe(false);
    expect(chapterRef({ book: 'I Samuel', chapter: 3 })).toBe('I Samuel 3');
    expect(chapterXpId({ book: 'I Samuel', chapter: 3 })).toBe('tanakh:I Samuel:3');
  });
});

describe('progress', () => {
  it('adds chapters once, sorted', () => {
    const a = addReadChapter({}, { book: 'Ruth', chapter: 3 });
    const b = addReadChapter(a, { book: 'Ruth', chapter: 1 });
    expect(b.Ruth).toEqual([1, 3]);
    expect(addReadChapter(b, { book: 'Ruth', chapter: 3 })).toBe(b);
  });

  it('gives the fraction of a book read', () => {
    expect(bookProgress({ Ruth: [1, 2] }, 'Ruth')).toBe(0.5);
    expect(bookProgress({}, 'Ruth')).toBe(0);
    expect(bookProgress({ Obadiah: [1] }, 'Obadiah')).toBe(1);
    expect(bookProgress({}, 'Tobit')).toBe(0);
  });
});

describe('numberLabel', () => {
  it('uses digits in English and Hebrew letters in Hebrew', () => {
    expect(numberLabel(15, false)).toBe('15');
    expect(numberLabel(1, true)).toBe('א');
    expect(numberLabel(15, true)).toBe('טו');
    expect(numberLabel(150, true)).toBe('קנ');
  });
});

describe('chapterAtTrackIndex', () => {
  it('maps track units to chapters across book boundaries', () => {
    expect(chapterAtTrackIndex(0)).toEqual({ book: 'Genesis', chapter: 1 });
    expect(chapterAtTrackIndex(49)).toEqual({ book: 'Genesis', chapter: 50 });
    expect(chapterAtTrackIndex(50)).toEqual({ book: 'Exodus', chapter: 1 });
    expect(chapterAtTrackIndex(928)).toEqual({ book: 'II Chronicles', chapter: 36 });
  });

  it('returns null out of range', () => {
    expect(chapterAtTrackIndex(-1)).toBeNull();
    expect(chapterAtTrackIndex(929)).toBeNull();
  });
});
