// Edot HaMizrach weekday siddur structure on Sefaria (`Siddur Edot HaMizrach`).
// Refs and insert positions: .work/research/sefaria.md §C. The Amidah is one node whose
// numbering differs between Shacharit, Mincha and Arvit, so inserts are found by their
// headings / opening words (tags and nikud ignored) rather than segment numbers.
// Inline inserts inside a segment (Zachreinu, Morid HaTal / Mashiv HaRuach, HaMelech
// HaKadosh, HaMelech HaMishpat, Uchtov, B'Sefer Chaim) are left to the reader's markup.
import type { Condition, SegmentRule, SiddurContent, SiddurSection, SiddurSectionId } from '@/lib/siddur';

export const EDOT_VERSIONS = {
  // The leading space is part of Sefaria's version title.
  he: ' Shaliehsaboo Edition',
  en: 'Sefaria Community Translation',
} as const;

const P = 'Siddur Edot HaMizrach, ';

// `enSegments` (checked against Sefaria 2026-09-29, task 062): in these sections the English is
// index-aligned with the Hebrew, blank where a segment is untranslated, and simply ends early;
// the trailing Hebrew-only segments are closing notes, Kaddish or psalms without a translation.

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
    // Not Shacharit 73, "בראש חודש אומרים כאן הלל": that note goes with Hallel (SHACHARIT_RULES).
    notHe: 'כאן הלל',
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

/** A public fast other than Tisha B'Av (or none): Condition has no negation, so list them. */
const NOT_TISHA_BAV = {
  any: [{ fastDay: false }, { fastDay: 'gedaliah' }, { fastDay: 'tevet' }, { fastDay: 'esther' }, { fastDay: 'tammuz' }],
} as const satisfies Condition;

/**
 * Aneinu in Shacharit and Mincha: the chazan's (Shacharit 15-17, Mincha 14-16) and the
 * individual's in Shema Koleinu (Shacharit 30-31, Mincha 32-33). Anchored on the fast-day
 * wording so that Avinu Malkeinu's "חננו ועננו", the Arvit Kedushah and the Mincha notes on
 * accepting a private fast ("הרוצה להתענות", "ביום תענית") do not match. Not the Mincha note
 * that on a fast day Birkat Kohanim is said at a late Mincha (Mincha 52): that is not an insert.
 */
const ANEINU: SegmentRule = {
  matchHe: ['בתענית', 'עננו אבינו עננו', 'נוסח עננו', 'ברוך אתה יהוה העונה'],
  notHe: 'מנחה קטנה',
  when: { aneinu: true },
};

const amidah = (ref: string, enSegments: number | undefined, extra: SegmentRule[] = []) =>
  s('amidah', 'Amidah', 'עמידה', ref, {
    enSegments,
    segmentRules: [...AMIDAH_RULES, ...extra],
  });

const TACHANUN = { tachanun: true } as const;

/** Havdalah at home: its own page, and the end of Arvit after Shabbat. */
const HAVDALAH_REF = 'Havdalah, Havdala';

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
  s('petichatEliyahu', 'Petichat Eliyahu', 'פתיחת אליהו', W + 'Petichat Eliyahu', { enSegments: 4 }),
  s('tallit', 'Putting on the Tallit', 'סדר עטיפת ציצית', W + 'Order of Talit'),
  s('tefillin', 'Putting on Tefillin', 'סדר הנחת תפילין', W + 'Order of Tefillin', { enSegments: 3 }),
  s('hannahsPrayer', "Hannah's Prayer", 'ותתפלל חנה', W + "Hanna's Prayer", { hebrewOnly: true }),
  s('morningPrayer', 'Morning Prayer', 'תפילת שחרית', W + 'Morning Prayer', { hebrewOnly: true }),
  // The English drifts out of line with the Hebrew from segment 19, so Hebrew only.
  s('ketoret', 'Incense Offering', 'פטום הקטורת', W + 'Incense Offering', { hebrewOnly: true }),
  s('hodu', 'Hodu', 'הודו', W + 'Hodu', { hebrewOnly: true }),
  s('pesukeiDezimra', "Pesukei D'Zimra", 'פסוקי דזמרה', W + "Pesukei D'Zimra", { enSegments: 19 }),
  s('shema', 'Shema and its Blessings', 'קריאת שמע וברכותיה', W + 'The Shema'),
  // Avinu Malkeinu is inside the Shacharit Amida node (segments 74-106).
  amidah(W + 'Amida', 106, [
    ANEINU,
    // Segment 73, "on Rosh Chodesh say Hallel here": shown whenever Hallel is said.
    { matchHe: 'בראש חודש אומרים כאן הלל', when: { hallel: true } },
    {
      segment: 74,
      to: 106,
      when: { avinuMalkeinu: true },
    },
  ]),
  s('hallel', 'Hallel', 'הלל', RC + 'Hallel', {
    hebrewOnly: true,
    when: { hallel: true },
  }),
  s('vidui', 'Vidui and Tachanun', 'וידוי ונפילת אפים', W + 'Vidui', {
    enSegments: 10,
    when: TACHANUN,
  }),
  s('torahReading', 'Torah Reading', 'קריאת התורה', W + 'Torah Reading', {
    hebrewOnly: true,
    // Mon/Thu, Rosh Chodesh and Chol HaMoed, Chanukah and Purim.
    when: {
      any: [{ weekdays: [1, 4] }, { yaalehVeyavo: true }, { alHanissim: true }],
    },
  }),
  s('ashrei', 'Ashrei', 'אשרי', W + 'Ashrei', {
    enSegments: 4,
    // Lamenatze'ach (6), after the source's note (5) "on a day without Tachanun skip Lamenatze'ach"
    // (Kaf HaChaim 131:37).
    segmentRules: [{ segment: 5, to: 6, when: { lamenatzeach: true }, quiet: true }],
  }),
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
  s('aleinu', 'Aleinu', 'עלינו', W + 'Alenu', { enSegments: 3, when: NOT_RC }),
  s('aleinuRoshChodesh', 'Aleinu', 'עלינו', RC + 'Alenu', { hebrewOnly: true, when: ON_RC }),
];

const mincha: SiddurSection[] = [
  s('offerings', 'Offerings and Ashrei', 'קרבנות ואשרי', 'Weekday Mincha, Offerings'),
  // Live source check 2026-09-29: Offerings includes Ashrei and Half Kaddish;
  // Amida ends with Avinu Malkeinu and the no-Tachanun verses.
  amidah('Weekday Mincha, Amida', undefined, [
    ANEINU,
    // Nachem (27) and its ending "מנחם ציון" (28) replace the ending "בונה ירושלים" (29) on
    // Tisha B'Av only.
    { matchHe: ['בתשעה באב', 'ברוך אתה יהוה, מנחם ציון'], when: { fastDay: 'av' } },
    { matchHe: 'ברוך אתה יהוה, בונה ירושלים', when: NOT_TISHA_BAV },
    // Birkat Kohanim (51-63, heading to the chazan's "Elokeinu") only at a late Mincha on a public
    // fast, as the source's own note (52) says.
    { segment: 51, to: 63, when: { fastDay: true } },
    {
      segment: 73,
      to: 105,
      when: { avinuMalkeinu: true },
    },
    { segment: 106, to: 107, when: { tachanun: false } },
  ]),
  s('vidui', 'Vidui and Tachanun', 'וידוי ונפילת אפים', 'Weekday Mincha, Vidui', {
    enSegments: 19,
    // Keep the concluding Kaddishes even when the confession is omitted.
    segmentRules: [
      { segment: 1, to: 10, when: TACHANUN },
      { segment: 16, to: 17, when: { weekdays: [0, 1, 2, 3, 4] } },
      { segment: 18, to: 19, when: { weekdays: [5] } },
      { segment: 20, to: 21, when: { fastDay: true } },
    ],
  }),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday Mincha, Alenu', { enSegments: 3 }),
];

const maariv: SiddurSection[] = [
  s('barchu', 'Barchu', 'ברכו', 'Weekday Arvit, Barchu'),
  s('shema', 'Shema and its Blessings', 'קריאת שמע וברכותיה', 'Weekday Arvit, The Shema'),
  // "Amidah" in Arvit, "Amida" in Shacharit and Mincha.
  // The node includes Motza'ei Shabbat passages, Full Kaddish, Psalm 121,
  // Mourner's Kaddish and Barchu. Count the Omer here, before Alenu.
  // Aneinu at Arvit (27, "בתשעה באב יש אומרים", with the three-fasts version 28) is printed for
  // Tisha B'Av night only, as a custom some keep: shown then as an insert, with the source's
  // "some say" heading left for the reader to decide. The `aneinu` flag is for the individual's
  // Aneinu by day, so it is never set at Maariv.
  amidah('Weekday Arvit, Amidah', 67, [
    { matchHe: ['בתשעה באב', 'נוסח עננו'], when: { fastDay: 'av' } },
    { segment: 53, to: 61, when: { motzaeiShabbat: true } },
  ]),
  s('sefiratHaomer', 'Counting the Omer', 'ספירת העומר', 'Counting of the Omer', {
    when: { omer: true },
  }),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday Arvit, Alenu', { enSegments: 3 }),
  // After Arvit, Havdalah over the cup at home (SA OC 294:1, 296:1), after Shabbat, except when Yom
  // Tov or Tisha B'Av begins (the cup waits for the end of the fast: 556:1), and after Yom Tov.
  s('havdalah', 'Havdalah at home, after Maariv', 'הבדלה בבית, אחרי ערבית', HAVDALAH_REF, {
    enSegments: 16,
    when: { any: [{ motzaeiShabbat: true, isRestDay: false, ...NOT_TISHA_BAV }, { motzaeiYomTov: true }] },
    // 12 spices, 13-14 the flame: after Yom Tov, wine alone (491:1); after Yom Kippur, with a
    // flame (624:3-4). The source's own note (11) says the same.
    segmentRules: [
      { segment: 12, when: { motzaeiShabbat: true }, quiet: true },
      { segment: 13, to: 14, when: { any: [{ motzaeiShabbat: true }, { motzaeiYomTov: 'yomKippur' }] }, quiet: true },
    ],
  }),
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
    brachotFood: [
      s('brachot', 'Blessings on Food', 'ברכות הנהנין', 'Blessings on Enjoyments', { enSegments: 13 }),
    ],
    // Live checked 2026-09-29 in the pinned CC0 editions above.
    boreiNefashot: [
      s('boreiNefashot', 'Borei Nefashot', 'בורא נפשות', 'Blessings on Enjoyments 12-13'),
    ],
    brachotSights: [
      s('brachotSights', 'Rainbow', 'קשת', 'Assorted Blessings and Prayers, Rainbow', {
        hebrewOnly: true,
      }),
      s(
        'brachot',
        'Lightning and Thunder',
        'ברקים ורעמים',
        'Assorted Blessings and Prayers, Blessings on Lighting and Thunder',
      ),
    ],
    // The English stops before the after-blessing (checked 2026-09-29).
    havdalah: [s('havdalah', 'Havdalah', 'הבדלה', HAVDALAH_REF, { enSegments: 16 })],
    birkatHalevana: [s('birkatHalevana', 'Kiddush Levana', 'ברכת הלבנה', 'Blessing of the Moon')],
    chanukahLights: [
      s(
        'chanukahLights',
        'Chanukah Candle Lighting',
        'הדלקת נרות חנוכה',
        'Hanukkah, Menorah Lighting',
      ),
    ],
    tefilatHaderech: [
      s(
        'tefilatHaderech',
        'Tefilat HaDerech',
        'תפילת הדרך',
        "Assorted Blessings and Prayers, Traveler's Prayer",
        { enSegments: 3 },
      ),
    ],
  },
};
