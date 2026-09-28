// Edot HaMizrach weekday siddur structure on Sefaria (`Siddur Edot HaMizrach`).
// Refs and insert positions: .work/research/sefaria.md §C. The Amidah is one node whose
// numbering differs between Shacharit, Mincha and Arvit, so inserts are found by their
// headings / opening words (tags and nikud ignored) rather than segment numbers.
// Inline inserts inside a segment (Zachreinu, Morid HaTal / Mashiv HaRuach, HaMelech
// HaKadosh, HaMelech HaMishpat, Uchtov, B'Sefer Chaim) are left to the reader's markup.
import type { SegmentRule, SiddurContent, SiddurSection, SiddurSectionId } from '@/lib/siddur';

export const EDOT_VERSIONS = {
  // The leading space is part of Sefaria's version title.
  he: ' Shaliehsaboo Edition',
  en: 'Sefaria Community Translation',
} as const;

const P = 'Siddur Edot HaMizrach, ';

function s(
  id: SiddurSectionId,
  titleEn: string,
  titleHe: string,
  ref: string,
  extra: Partial<SiddurSection> = {},
): SiddurSection {
  return { id, titleEn, titleHe, ref: P + ref, ...extra };
}

/** Calendar inserts shared by every Edot Amidah. */
const AMIDAH_RULES: SegmentRule[] = [
  // Two whole alternative blessings (Shacharit 19-20 summer, 21-22 winter).
  {
    // Not bare 'ברכנו': that also opens Birkat Kohanim ("אלהינו ואלהי אבותינו, ברכנו בברכה").
    matchHe: ['בקיץ', 'ברכנו יהוה'],
    notHe: 'בחורף',
    when: { rainRequest: 'tenBeracha' },
  },
  {
    matchHe: ['בחורף', 'ברך עלינו'],
    notHe: 'בקיץ',
    when: { rainRequest: 'tenTalUmatar' },
  },
  // Aneinu: chazan's (Shacharit 15-17) and individual's in Shema Koleinu (30-31). Anchored on
  // the fast-day wording so that Avinu Malkeinu's "חננו ועננו", the Arvit Kedushah and the
  // Mincha notes on accepting a private fast ("הרוצה להתענות", "ביום תענית") do not match.
  {
    matchHe: ['בתענית', 'בתשעה באב', 'עננו אבינו עננו', 'נוסח עננו', 'ברוך אתה יהוה העונה בעת צרה'],
    when: { aneinu: true },
  },
  // Ya'aleh V'Yavo with its Rosh Chodesh / Pesach / Sukkot variants (Shacharit 34-39).
  {
    matchHe: [
      'אלהינו ואלהי אבותינו יעלה',
      'יעלה ויבא',
      'יעלה ויבוא',
      'ראש חודש',
      'ראש החודש',
      'בראש חדש',
      'חג המצות',
      'בפסח',
      'חג הסכות',
      'חג הסוכות',
      'בסוכות',
      'בחול המועד',
    ],
    when: { yaalehVeyavo: true },
  },
  // Al HaNissim (Shacharit 46-47), Chanukah (48), Purim (49).
  {
    matchHe: ['על הנסים', 'ועל הנסים', 'בחנוכה ובפורים'],
    when: { alHanissim: true },
  },
  {
    matchHe: ['בחנוכה', 'בימי מתתיהו', 'בימי מתתיה'],
    notHe: 'פורים',
    when: { alHanissim: 'chanukah' },
  },
  {
    matchHe: ['בפורים', 'בימי מרדכי'],
    notHe: 'חנוכה',
    when: { alHanissim: 'purim' },
  },
];

const amidah = (ref: string, extra: SegmentRule[] = []) =>
  s('amidah', 'Amidah', 'עמידה', ref, {
    segmentRules: [...AMIDAH_RULES, ...extra],
  });

const TACHANUN = { tachanun: true } as const;

const shacharit: SiddurSection[] = [
  s(
    'morningBlessings',
    'Morning Blessings',
    'ברכות השחר',
    'Preparatory Prayers, Morning Blessings',
  ),
  s('torahBlessings', 'Torah Blessings', 'ברכות התורה', 'Preparatory Prayers, Torah Blessings'),
  s('hodu', 'Hodu', 'הודו', 'Weekday Shacharit, Hodu', { hebrewOnly: true }),
  s('pesukeiDezimra', "Pesukei D'Zimra", 'פסוקי דזמרה', "Weekday Shacharit, Pesukei D'Zimra"),
  s('shema', 'Shema and its Blessings', 'קריאת שמע וברכותיה', 'Weekday Shacharit, The Shema'),
  // Avinu Malkeinu is inside the Shacharit Amida node (segments 74-106).
  amidah('Weekday Shacharit, Amida', [
    {
      segment: 74,
      to: 106,
      when: { aseretYemeiTeshuva: true, tachanun: true },
    },
  ]),
  s('hallel', 'Hallel', 'הלל', 'Rosh Hodesh, Hallel', {
    hebrewOnly: true,
    when: { hallel: true },
  }),
  s('vidui', 'Vidui and Tachanun', 'וידוי ונפילת אפים', 'Weekday Shacharit, Vidui', {
    when: TACHANUN,
  }),
  s('torahReading', 'Torah Reading', 'קריאת התורה', 'Weekday Shacharit, Torah Reading', {
    hebrewOnly: true,
    // Mon/Thu, Rosh Chodesh and Chol HaMoed, Chanukah and Purim.
    when: {
      any: [{ weekdays: [1, 4] }, { yaalehVeyavo: true }, { alHanissim: true }],
    },
  }),
  s('ashrei', 'Ashrei', 'אשרי', 'Weekday Shacharit, Ashrei'),
  s('uvaLetzion', "U'va LeTzion", 'ובא לציון', 'Weekday Shacharit, Uva LeSion', {
    hebrewOnly: true,
  }),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday Shacharit, Alenu'),
];

const mincha: SiddurSection[] = [
  s('offerings', 'Offerings and Ashrei', 'קרבנות ואשרי', 'Weekday Mincha, Offerings'),
  amidah('Weekday Mincha, Amida'),
  s('vidui', 'Vidui and Tachanun', 'וידוי ונפילת אפים', 'Weekday Mincha, Vidui', {
    when: TACHANUN,
  }),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday Mincha, Alenu'),
];

const maariv: SiddurSection[] = [
  s('barchu', 'Barchu', 'ברכו', 'Weekday Arvit, Barchu'),
  s('shema', 'Shema and its Blessings', 'קריאת שמע וברכותיה', 'Weekday Arvit, The Shema'),
  // "Amidah" in Arvit, "Amida" in Shacharit and Mincha.
  amidah('Weekday Arvit, Amidah'),
  s('sefiratHaomer', 'Counting the Omer', 'ספירת העומר', 'Counting of the Omer', {
    when: { omer: true },
  }),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday Arvit, Alenu'),
];

export const EDOT: SiddurContent = {
  nusach: 'edot',
  versions: EDOT_VERSIONS,
  services: {
    shacharit,
    mincha,
    maariv,
    kriatShemaAlHamita: [
      s('kriatShemaAlHamita', 'Bedtime Shema', 'קריאת שמע על המיטה', 'Bedtime Shema'),
    ],
    birkatHamazon: [s('birkatHamazon', 'Birkat HaMazon', 'ברכת המזון', 'Post Meal Blessing')],
    meeinShalosh: [
      s('meeinShalosh', "Me'ein Shalosh", 'ברכה מעין שלוש', 'Al Hamihya', {
        hebrewOnly: true,
      }),
    ],
    asherYatzar: [
      s('asherYatzar', 'Asher Yatzar', 'אשר יצר', 'Preparatory Prayers, Morning Blessings 5'),
    ],
    brachotFood: [s('brachot', 'Blessings on Food', 'ברכות הנהנין', 'Blessings on Enjoyments')],
    tefilatHaderech: [
      s(
        'tefilatHaderech',
        'Tefilat HaDerech',
        'תפילת הדרך',
        "Assorted Blessings and Prayers, Traveler's Prayer",
      ),
    ],
  },
};
