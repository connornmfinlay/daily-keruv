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

const W = 'Weekday Shacharit, ';
const RC = 'Rosh Hodesh, ';
const ON_RC = { roshChodesh: true } as const;
const NOT_RC = { roshChodesh: false } as const;

/**
 * Only today's psalm of the Levites: each day is a `מזמור ליום …` heading segment followed by
 * the psalm, which opens with its first word and the Tehillim citation.
 */
const DAYS: [string, string][] = [
  ['ראשון', 'לדוד (תהילים כ״ד'],
  ['שני', 'שיר (תהילים מ״ח'],
  ['שלישי', 'מזמור (תהילים פ״ב'],
  ['רביעי', 'אל נקמות (תהילים צ״ד'],
  ['חמישי', 'למנצח (תהילים פ״א'],
  ['ששי', '(תהילים צ״ג'],
];
/** An empty `any` never holds: for inserts the calendar cannot tell. */
const NEVER = { any: [] };
const SONG_OF_THE_DAY_RULES: SegmentRule[] = [
  ...DAYS.map(([day, psalm], i): SegmentRule => ({
    matchHe: [`מזמור ליום ${day}`, psalm],
    when: { weekdays: [i] },
  })),
  // Extra psalms for special days, each a heading segment plus the psalm.
  { segment: 15, to: 16, when: { any: [{ fastDay: 'gedaliah' }, { fastDay: 'tevet' }] } },
  // Psalm 85, the day after Yom Kippur (11 Tishrei): no flag for it, so hidden.
  { segment: 17, to: 18, when: NEVER },
  { segment: 19, to: 20, when: { alHanissim: 'chanukah' } },
  { segment: 21, to: 22, when: { any: [{ alHanissim: 'purim' }, { fastDay: 'esther' }] } },
  { segment: 23, to: 24, when: { fastDay: 'tammuz' } },
  // Psalm 49, in a house of mourning: not a calendar matter, so hidden.
  { segment: 25, to: 26, when: NEVER },
];
const RC_SONG_OF_THE_DAY_RULES: SegmentRule[] = [
  ...DAYS.map(([day, psalm], i): SegmentRule => ({
    matchHe: [`מזמור ליום ${day}`, psalm],
    when: { weekdays: [i] },
  })),
  { segment: 14, when: { alHanissim: 'chanukah' } },
];

const shacharit: SiddurSection[] = [
  s('modehAni', 'Modeh Ani', 'מודה אני', 'Preparatory Prayers, Modeh Ani'),
  s(
    'morningBlessings',
    'Morning Blessings',
    'ברכות השחר',
    'Preparatory Prayers, Morning Blessings',
  ),
  s('torahBlessings', 'Torah Blessings', 'ברכות התורה', 'Preparatory Prayers, Torah Blessings'),
  s('petichatEliyahu', 'Petichat Eliyahu', 'פתיחת אליהו', W + 'Petichat Eliyahu'),
  s('tallit', 'Putting on the Tallit', 'סדר עטיפת ציצית', W + 'Order of Talit'),
  s('tefillin', 'Putting on Tefillin', 'סדר הנחת תפילין', W + 'Order of Tefillin'),
  s('hannahsPrayer', "Hannah's Prayer", 'ותתפלל חנה', W + "Hanna's Prayer", { hebrewOnly: true }),
  s('morningPrayer', 'Morning Prayer', 'תפילת שחרית', W + 'Morning Prayer', { hebrewOnly: true }),
  // The English drifts out of line with the Hebrew from segment 19, so Hebrew only.
  s('ketoret', 'Incense Offering', 'פטום הקטורת', W + 'Incense Offering', { hebrewOnly: true }),
  s('hodu', 'Hodu', 'הודו', W + 'Hodu', { hebrewOnly: true }),
  s('pesukeiDezimra', "Pesukei D'Zimra", 'פסוקי דזמרה', W + "Pesukei D'Zimra"),
  s('shema', 'Shema and its Blessings', 'קריאת שמע וברכותיה', W + 'The Shema'),
  // Avinu Malkeinu is inside the Shacharit Amida node (segments 74-106).
  amidah(W + 'Amida', [
    {
      segment: 74,
      to: 106,
      when: { aseretYemeiTeshuva: true, tachanun: true },
    },
  ]),
  s('hallel', 'Hallel', 'הלל', RC + 'Hallel', {
    hebrewOnly: true,
    when: { hallel: true },
  }),
  s('vidui', 'Vidui and Tachanun', 'וידוי ונפילת אפים', W + 'Vidui', {
    when: TACHANUN,
  }),
  s('torahReading', 'Torah Reading', 'קריאת התורה', W + 'Torah Reading', {
    hebrewOnly: true,
    // Mon/Thu, Rosh Chodesh and Chol HaMoed, Chanukah and Purim.
    when: {
      any: [{ weekdays: [1, 4] }, { yaalehVeyavo: true }, { alHanissim: true }],
    },
  }),
  s('ashrei', 'Ashrei', 'אשרי', W + 'Ashrei'),
  // On Rosh Chodesh the `Rosh Hodesh` node's closing prayers replace the ordinary ones, in
  // that node's order: Uva LeSion, Song of the Day, Mussaf, Barchi Nafshi, Kaveh, Incense, Alenu.
  s('uvaLetzion', "U'va LeTzion", 'ובא לציון', W + 'Uva LeSion', {
    hebrewOnly: true,
    when: NOT_RC,
  }),
  s('uvaLetzionRoshChodesh', "U'va LeTzion", 'ובא לציון', RC + 'Uva LeSion', {
    hebrewOnly: true,
    when: ON_RC,
  }),
  // Not in the Rosh Hodesh node, so said on Rosh Chodesh too.
  s('beitYaakov', 'Beit Yaakov', 'בית יעקב', W + 'Beit Yaakov', { hebrewOnly: true }),
  s('songOfTheDay', 'Song of the Day', 'שיר של יום', W + 'Song of the Day', {
    hebrewOnly: true,
    when: NOT_RC,
    segmentRules: SONG_OF_THE_DAY_RULES,
  }),
  s('songOfTheDayRoshChodesh', 'Song of the Day', 'שיר של יום', RC + 'Song of the Day', {
    hebrewOnly: true,
    when: ON_RC,
    segmentRules: RC_SONG_OF_THE_DAY_RULES,
  }),
  s('musafRoshChodesh', 'Musaf for Rosh Chodesh', 'מוסף לראש חודש', RC + 'Mussaf', {
    hebrewOnly: true,
    when: ON_RC,
  }),
  s('barchiNafshi', 'Barchi Nafshi (Psalm 104)', 'ברכי נפשי', RC + 'Barchi Nafshi', {
    hebrewOnly: true,
    when: ON_RC,
  }),
  // The English drifts out of line with the Hebrew from segment 13, so Hebrew only.
  s('kaveh', 'Kaveh', 'קוה', W + 'Kaveh', { hebrewOnly: true, when: NOT_RC }),
  s('kavehRoshChodesh', 'Kaveh', 'קוה', RC + 'Kaveh', { hebrewOnly: true, when: ON_RC }),
  s('ketoretRoshChodesh', 'Incense Offering', 'פטום הקטורת', RC + 'Incense Offering', {
    hebrewOnly: true,
    when: ON_RC,
  }),
  s('aleinu', 'Aleinu', 'עלינו', W + 'Alenu', { when: NOT_RC }),
  s('aleinuRoshChodesh', 'Aleinu', 'עלינו', RC + 'Alenu', { hebrewOnly: true, when: ON_RC }),
];

const mincha: SiddurSection[] = [
  s('offerings', 'Offerings and Ashrei', 'קרבנות ואשרי', 'Weekday Mincha, Offerings'),
  // Live source check 2026-09-29: Offerings includes Ashrei and Half Kaddish;
  // Amida ends with Avinu Malkeinu and the no-Tachanun verses.
  amidah('Weekday Mincha, Amida', [
    {
      segment: 73,
      to: 105,
      when: { aseretYemeiTeshuva: true, tachanun: true },
    },
    { segment: 106, to: 107, when: { tachanun: false } },
  ]),
  s('vidui', 'Vidui and Tachanun', 'וידוי ונפילת אפים', 'Weekday Mincha, Vidui', {
    // Keep the concluding Kaddishes even when the confession is omitted.
    segmentRules: [
      { segment: 1, to: 10, when: TACHANUN },
      { segment: 16, to: 17, when: { weekdays: [0, 1, 2, 3, 4] } },
      { segment: 18, to: 19, when: { weekdays: [5] } },
      { segment: 20, to: 21, when: { fastDay: true } },
    ],
  }),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday Mincha, Alenu'),
];

const maariv: SiddurSection[] = [
  s('barchu', 'Barchu', 'ברכו', 'Weekday Arvit, Barchu'),
  s('shema', 'Shema and its Blessings', 'קריאת שמע וברכותיה', 'Weekday Arvit, The Shema'),
  // "Amidah" in Arvit, "Amida" in Shacharit and Mincha.
  // The node includes Motza'ei Shabbat passages, Full Kaddish, Psalm 121,
  // Mourner's Kaddish and Barchu. Count the Omer here, before Alenu.
  amidah('Weekday Arvit, Amidah', [{ segment: 53, to: 61, when: { motzaeiShabbat: true } }]),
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
