import {
  inRange,
  isValidVerse,
  nextTorahChapter,
  parseRange,
  parshaRange,
  prevTorahChapter,
  rangeChapters,
  TORAH_BOOKS,
  verseRef,
  versesInChapter,
} from '../torahFeed';

describe('torahFeed', () => {
  it('lists the Five Books of Moses in order', () => {
    expect(TORAH_BOOKS.map((b) => b.title)).toEqual(['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']);
  });

  it('moves between chapters within the Torah only', () => {
    expect(nextTorahChapter('Genesis', 1)).toEqual({ book: 'Genesis', chapter: 2 });
    expect(nextTorahChapter('Genesis', 50)).toEqual({ book: 'Exodus', chapter: 1 });
    expect(nextTorahChapter('Deuteronomy', 34)).toBeNull();
    expect(prevTorahChapter('Exodus', 1)).toEqual({ book: 'Genesis', chapter: 50 });
    expect(prevTorahChapter('Genesis', 1)).toBeNull();
    expect(nextTorahChapter('Joshua', 1)).toBeNull();
  });

  it('validates verse positions', () => {
    expect(isValidVerse({ book: 'Genesis', chapter: 1, verse: 1 })).toBe(true);
    expect(isValidVerse({ book: 'Genesis', chapter: 51, verse: 1 })).toBe(false);
    expect(isValidVerse({ book: 'Joshua', chapter: 1, verse: 1 })).toBe(false);
    expect(isValidVerse({ book: 'Genesis', chapter: 1, verse: 0 })).toBe(false);
    expect(verseRef({ book: 'Exodus', chapter: 20, verse: 2 })).toBe('Exodus 20:2');
  });

  it('parses single-book ranges', () => {
    expect(parseRange('Genesis 1:1-6:8')).toEqual({ book: 'Genesis', start: { chapter: 1, verse: 1 }, end: { chapter: 6, verse: 8 } });
    expect(parseRange('Exodus 12:1-20')).toEqual({ book: 'Exodus', start: { chapter: 12, verse: 1 }, end: { chapter: 12, verse: 20 } });
    expect(parseRange('Isaiah 1:1-5')).toBeNull();
    expect(parseRange('Genesis 6:8-1:1')).toBeNull();
    expect(parseRange('nonsense')).toBeNull();
  });

  it('gets parsha ranges from hebcal, combined parshiot as one range', () => {
    expect(parshaRange(['Bereshit'])).toEqual({ book: 'Genesis', start: { chapter: 1, verse: 1 }, end: { chapter: 6, verse: 8 } });
    expect(parshaRange(['Vayakhel', 'Pekudei'])).toEqual({
      book: 'Exodus',
      start: { chapter: 35, verse: 1 },
      end: { chapter: 40, verse: 38 },
    });
    expect(parshaRange([])).toBeNull();
    expect(parshaRange(['Not a parsha'])).toBeNull();
  });

  it('knows which verses and chapters a range covers', () => {
    const r = parseRange('Genesis 2:4-3:3')!;
    expect(rangeChapters(r)).toEqual([2, 3]);
    expect(inRange(r, { book: 'Genesis', chapter: 2, verse: 3 })).toBe(false);
    expect(inRange(r, { book: 'Genesis', chapter: 2, verse: 4 })).toBe(true);
    expect(inRange(r, { book: 'Genesis', chapter: 3, verse: 3 })).toBe(true);
    expect(inRange(r, { book: 'Genesis', chapter: 3, verse: 4 })).toBe(false);
    expect(inRange(r, { book: 'Exodus', chapter: 2, verse: 5 })).toBe(false);
    expect(versesInChapter('Genesis', 2, 25, r)).toEqual(Array.from({ length: 22 }, (_, i) => i + 4));
    expect(versesInChapter('Genesis', 3, 24, r)).toEqual([1, 2, 3]);
    expect(versesInChapter('Genesis', 4, 3, null)).toEqual([1, 2, 3]);
  });
});
