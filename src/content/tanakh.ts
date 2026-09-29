/**
 * Tanakh study catalogue: the 39 books in Sefaria's order, with Hebrew names and chapter counts.
 * Titles and counts only; chapter text is fetched on demand through the text store.
 * Chapter counts verified live against `https://www.sefaria.org/api/v2/raw/index/<Title>`
 * (schema.lengths[0]) on 2026-09-29; run `node scripts/verify-tanakh.mjs` to check again.
 */
export type TanakhSection = 'torah' | 'neviim' | 'ketuvim';

export type TanakhBook = {
  /** Sefaria title, also the ref prefix ("Genesis 1"). */
  title: string;
  he: string;
  section: TanakhSection;
  chapters: number;
};

export const TANAKH_SECTIONS: readonly TanakhSection[] = ['torah', 'neviim', 'ketuvim'];

/** Hebrew Miqra according to the Masorah (CC BY-SA), English JPS 1917 (PD). */
export const TANAKH_VERSIONS = {
  he: 'Miqra according to the Masorah',
  en: 'The Holy Scriptures: A New Translation (JPS 1917)',
} as const;

export const TANAKH: readonly TanakhBook[] = [
  { title: 'Genesis', he: 'בראשית', section: 'torah', chapters: 50 },
  { title: 'Exodus', he: 'שמות', section: 'torah', chapters: 40 },
  { title: 'Leviticus', he: 'ויקרא', section: 'torah', chapters: 27 },
  { title: 'Numbers', he: 'במדבר', section: 'torah', chapters: 36 },
  { title: 'Deuteronomy', he: 'דברים', section: 'torah', chapters: 34 },
  { title: 'Joshua', he: 'יהושע', section: 'neviim', chapters: 24 },
  { title: 'Judges', he: 'שופטים', section: 'neviim', chapters: 21 },
  { title: 'I Samuel', he: 'שמואל א', section: 'neviim', chapters: 31 },
  { title: 'II Samuel', he: 'שמואל ב', section: 'neviim', chapters: 24 },
  { title: 'I Kings', he: 'מלכים א', section: 'neviim', chapters: 22 },
  { title: 'II Kings', he: 'מלכים ב', section: 'neviim', chapters: 25 },
  { title: 'Isaiah', he: 'ישעיהו', section: 'neviim', chapters: 66 },
  { title: 'Jeremiah', he: 'ירמיהו', section: 'neviim', chapters: 52 },
  { title: 'Ezekiel', he: 'יחזקאל', section: 'neviim', chapters: 48 },
  { title: 'Hosea', he: 'הושע', section: 'neviim', chapters: 14 },
  { title: 'Joel', he: 'יואל', section: 'neviim', chapters: 4 },
  { title: 'Amos', he: 'עמוס', section: 'neviim', chapters: 9 },
  { title: 'Obadiah', he: 'עובדיה', section: 'neviim', chapters: 1 },
  { title: 'Jonah', he: 'יונה', section: 'neviim', chapters: 4 },
  { title: 'Micah', he: 'מיכה', section: 'neviim', chapters: 7 },
  { title: 'Nahum', he: 'נחום', section: 'neviim', chapters: 3 },
  { title: 'Habakkuk', he: 'חבקוק', section: 'neviim', chapters: 3 },
  { title: 'Zephaniah', he: 'צפניה', section: 'neviim', chapters: 3 },
  { title: 'Haggai', he: 'חגי', section: 'neviim', chapters: 2 },
  { title: 'Zechariah', he: 'זכריה', section: 'neviim', chapters: 14 },
  { title: 'Malachi', he: 'מלאכי', section: 'neviim', chapters: 3 },
  { title: 'Psalms', he: 'תהילים', section: 'ketuvim', chapters: 150 },
  { title: 'Proverbs', he: 'משלי', section: 'ketuvim', chapters: 31 },
  { title: 'Job', he: 'איוב', section: 'ketuvim', chapters: 42 },
  { title: 'Song of Songs', he: 'שיר השירים', section: 'ketuvim', chapters: 8 },
  { title: 'Ruth', he: 'רות', section: 'ketuvim', chapters: 4 },
  { title: 'Lamentations', he: 'איכה', section: 'ketuvim', chapters: 5 },
  { title: 'Ecclesiastes', he: 'קהלת', section: 'ketuvim', chapters: 12 },
  { title: 'Esther', he: 'אסתר', section: 'ketuvim', chapters: 10 },
  { title: 'Daniel', he: 'דניאל', section: 'ketuvim', chapters: 12 },
  { title: 'Ezra', he: 'עזרא', section: 'ketuvim', chapters: 10 },
  { title: 'Nehemiah', he: 'נחמיה', section: 'ketuvim', chapters: 13 },
  { title: 'I Chronicles', he: 'דברי הימים א', section: 'ketuvim', chapters: 29 },
  { title: 'II Chronicles', he: 'דברי הימים ב', section: 'ketuvim', chapters: 36 },
];
