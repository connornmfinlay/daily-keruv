import { bookUnits, booksFor, BOOKS, findBook, TALMUD_TRACTATES, TANAKH_BOOK_ID } from '../../content/books';
import { TANAKH, TANAKH_VERSIONS } from '../../content/tanakh';
import {
  bookFraction,
  chunkId,
  chunkSegments,
  dafYomiFor,
  filterRema,
  firstOpenChunk,
  nextChunk,
  splitRema,
  unitsToPrefetch,
  wordCount,
} from '../reading';

const words = (n: number) => Array.from({ length: n }, () => 'מילה').join(' ');

describe('wordCount', () => {
  it('counts words, ignoring markup', () => {
    expect(wordCount('<b>שמע</b> ישראל')).toBe(2);
    expect(wordCount('  ')).toBe(0);
  });
});

describe('chunkSegments', () => {
  it('groups short segments into chunks of about 120–200 words', () => {
    const he = Array.from({ length: 10 }, () => words(50));
    const chunks = chunkSegments(he);
    expect(chunks).toEqual([
      { start: 0, end: 3, words: 150 },
      { start: 3, end: 6, words: 150 },
      { start: 6, end: 9, words: 150 },
      { start: 9, end: 10, words: 50 },
    ]);
  });

  it('never splits a segment: a long one is a chunk on its own', () => {
    const chunks = chunkSegments([words(30), words(500), words(30)]);
    expect(chunks).toEqual([
      { start: 0, end: 1, words: 30 },
      { start: 1, end: 2, words: 500 },
      { start: 2, end: 3, words: 30 },
    ]);
  });

  it('closes a chunk before it would pass the maximum', () => {
    expect(chunkSegments([words(100), words(110), words(20)])).toEqual([
      { start: 0, end: 1, words: 100 },
      { start: 1, end: 3, words: 130 },
    ]);
  });

  it('counts English where a segment has no Hebrew, and handles empty text', () => {
    expect(chunkSegments([''], ['one two three'])).toEqual([{ start: 0, end: 1, words: 3 }]);
    expect(chunkSegments([])).toEqual([]);
  });
});

describe('nextChunk', () => {
  it('moves within a unit, then to the next unit, then stops', () => {
    expect(nextChunk({ unitIndex: 0, chunkIndex: 0 }, 2, 3)).toEqual({ unitIndex: 0, chunkIndex: 1 });
    expect(nextChunk({ unitIndex: 0, chunkIndex: 1 }, 2, 3)).toEqual({ unitIndex: 1, chunkIndex: 0 });
    expect(nextChunk({ unitIndex: 2, chunkIndex: 1 }, 2, 3)).toBeNull();
  });
});

describe('unitsToPrefetch', () => {
  it('prefetches only the later units the next 3 chunks may need', () => {
    expect(unitsToPrefetch({ unitIndex: 4, chunkIndex: 0 }, 5, 10)).toEqual([]);
    expect(unitsToPrefetch({ unitIndex: 4, chunkIndex: 3 }, 5, 10)).toEqual([5, 6]);
    expect(unitsToPrefetch({ unitIndex: 4, chunkIndex: 4 }, 5, 10)).toEqual([5, 6, 7]);
    expect(unitsToPrefetch({ unitIndex: 8, chunkIndex: 0 }, 1, 10)).toEqual([9]);
  });
});

describe('chunk ids and progress', () => {
  it('finds the first chunk of a unit not yet read', () => {
    const done = { [chunkId('talmud', { unitIndex: 3, chunkIndex: 0 })]: true };
    expect(firstOpenChunk('talmud', 3, 2, done)).toBe(1);
    expect(firstOpenChunk('talmud', 3, 1, done)).toBeNull();
    expect(firstOpenChunk('talmud', 4, 2, done)).toBe(0);
  });

  it('reports how far through a book the reader is', () => {
    expect(bookFraction({ unitIndex: 0, chunkIndex: 0 }, 10)).toBe(0);
    expect(bookFraction({ unitIndex: 5, chunkIndex: 1 }, 10, 2)).toBeCloseTo(0.55);
    expect(bookFraction({ unitIndex: 10, chunkIndex: 0 }, 10)).toBe(1);
  });
});

describe('dafYomiFor', () => {
  it('starts the 14th cycle with Berakhot 2 on 5 January 2020', () => {
    expect(dafYomiFor('2020-01-05')).toEqual({ tractate: 'Berakhot', daf: 2, unitIndex: 0 });
    expect(dafYomiFor(new Date(2020, 0, 6))).toMatchObject({ tractate: 'Berakhot', daf: 3, unitIndex: 1 });
  });

  it('maps hebcal names to Sefaria titles and to the Talmud book units', () => {
    const d = dafYomiFor('2026-09-28');
    expect(d).toMatchObject({ tractate: 'Bekhorot', daf: 10 });
    const unit = bookUnits(findBook('talmud')!)[d.unitIndex];
    expect(unit.ref).toBe('Bekhorot 10a-10b');
  });

  it('has no unit for Kinnim (Mishnah only)', () => {
    // Kinnim follows Meilah (22 dafim) in the cycle.
    let day = new Date(2020, 0, 5);
    let d = dafYomiFor(day);
    while (d.tractate !== 'Kinnim') {
      day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
      d = dafYomiFor(day);
    }
    expect(d.unitIndex).toBe(-1);
  });
});

describe('Rema glosses', () => {
  const seif = 'יתגבר כארי לעמוד בבוקר. <b>הגה</b>: ועל כל פנים לא יאחר.';

  it('splits the Mechaber from the Rema at "הגה"', () => {
    expect(splitRema(seif, 'he')).toEqual([
      { text: 'יתגבר כארי לעמוד בבוקר.', rema: false },
      { text: '<b>הגה</b>: ועל כל פנים לא יאחר.', rema: true },
    ]);
    expect(splitRema('One should rise. REMA: At least...', 'en')).toEqual([
      { text: 'One should rise.', rema: false },
      { text: 'REMA: At least...', rema: true },
    ]);
  });

  it('does not match הגה inside another word, and a whole-gloss segment is all Rema', () => {
    expect(splitRema('והגהות אחרות', 'he')).toEqual([{ text: 'והגהות אחרות', rema: false }]);
    expect(splitRema('הגה: וכן נוהגין', 'he')).toEqual([{ text: 'הגה: וכן נוהגין', rema: true }]);
  });

  it('hides the Rema for Sephardi and keeps it (marked) for Ashkenazi', () => {
    const parts = splitRema(seif, 'he');
    expect(filterRema(parts, 'sephardi')).toEqual([{ text: 'יתגבר כארי לעמוד בבוקר.', rema: false }]);
    expect(filterRema(parts, 'ashkenazi')).toEqual(parts);
  });
});

describe('book catalogue', () => {
  it('has no Tanya and shows the Mishnah Berurah to Ashkenazim only', () => {
    expect(BOOKS.map((b) => b.id)).not.toContain('tanya');
    expect(booksFor('ashkenazi').map((b) => b.id)).toContain('mishnah-berurah');
    expect(booksFor('sephardi').map((b) => b.id)).not.toContain('mishnah-berurah');
  });

  it('requests English for the Talmud only in Berakhot', () => {
    const units = bookUnits(findBook('talmud')!);
    const dafim = TALMUD_TRACTATES.reduce((n, t) => n + t.last - t.first + 1, 0);
    expect(units).toHaveLength(dafim);
    expect(units[0].versions.en).toBeTruthy();
    expect(units.find((u) => u.ref.startsWith('Shabbat'))?.versions.en).toBeUndefined();
  });

  it('takes Mishnah Berurah 1–186 from Wikisource and 187–697 from Sefaria', () => {
    const units = bookUnits(findBook('mishnah-berurah')!);
    expect(units).toHaveLength(697);
    expect(units[0]).toMatchObject({ source: 'wikisource', ref: 'wikisource:משנה ברורה על אורח חיים א' });
    expect(units[185]).toMatchObject({ source: 'wikisource', ref: 'wikisource:משנה ברורה על אורח חיים קפו' });
    expect(units[186]).toMatchObject({ source: 'sefaria', ref: 'Mishnah Berurah 187', versions: { he: 'On Your Way' } });
  });
});

describe('tanakh daily track', () => {
  const book = findBook(TANAKH_BOOK_ID)!;
  const units = bookUnits(book);

  it('has one chapter unit per chapter of the 39 books (929)', () => {
    expect(book.unit).toBe('chapter');
    expect(booksFor('ashkenazi')).toContain(book);
    expect(booksFor('sephardi')).toContain(book);
    expect(units).toHaveLength(TANAKH.reduce((n, b) => n + b.chapters, 0));
    expect(units).toHaveLength(929);
  });

  it('labels the first and last chapters and requests the Tanakh versions', () => {
    expect(units[0]).toMatchObject({ ref: 'Genesis 1', labelEn: 'Genesis 1', labelHe: 'בראשית א' });
    expect(units[0].versions).toEqual({ he: TANAKH_VERSIONS.he, en: TANAKH_VERSIONS.en });
    expect(units[928]).toMatchObject({ ref: 'II Chronicles 36', labelEn: 'II Chronicles 36' });
    expect(units[928].labelHe).toBe(`${TANAKH[38].he} לו`);
  });
});
