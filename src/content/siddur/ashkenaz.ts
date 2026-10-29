// Nusach Ashkenaz weekday siddur structure on Sefaria (`Siddur Ashkenaz`).
// Refs and insert segments: .work/research/sefaria.md §C. Inserts are by 1-based segment
// number within each Amidah blessing node (numbered differently in each service).
import type { Condition, SegmentRule, SiddurContent, SiddurSection, SiddurSectionId } from '@/lib/siddur';

export const ASHKENAZ_VERSIONS = {
  he: 'The Metsudah siddur, 1981',
  en: 'Translation based on the Metsudah linear siddur, by Avrohom Davis, 1981',
} as const;

/** Metsudah is CC-BY: show this wherever the Ashkenaz siddur text is displayed. */
export const METSUDAH_ATTRIBUTION = {
  en: 'Hebrew text and English translation: The Metsudah Siddur (1981), translation by Avrohom Davis, via Sefaria. Licensed CC-BY.',
  he: 'הנוסח העברי והתרגום לאנגלית: סידור מצודה (1981), תרגום אברהם דייוויס, באדיבות ספריא. ברישיון CC-BY.',
} as const;

const P = 'Siddur Ashkenaz, ';

/** Sefaria's title of the Daat Hebrew (Public Domain). */
const DAAT_TITLE = 'Daat Siddur Ashkenaz';

/**
 * Sections whose Hebrew is only in the Daat version on Sefaria, not Metsudah (research §B/§C).
 * Pinned to Daat, which Sefaria serves as their default Hebrew (checked 2026-09-30, task 091).
 */
const DAAT_HE = { he: DAAT_TITLE } as const;
/** Daat Hebrew with the Sefaria Community Translation (CC0) English (research §C). */
const DAAT_HE_CC0_EN = { he: DAAT_TITLE, en: 'Sefaria Community Translation' } as const;
/** Metsudah's Hebrew for the Hallel psalms is filed under this longer title (CC-BY). */
const METSUDAH_HALLEL_HE =
  'The Metsudah siddur: a new linear siddur with English translation by Avrohom Davis, 1981';

/** The only version of Veyiten Lekha on Sefaria (the trailing space is part of the title). */
const VESHINANTAM_HE = 'Siddur Veshinantam ';

const ASY = { aseretYemeiTeshuva: true } as const;

/** Havdalah at home (Daat Hebrew, CC0 English): its own page, and the end of Maariv after Shabbat. */
const HAVDALAH_REF = 'Shabbat, Havdalah';

/** Any day but Tisha B'Av: Condition has no negation, so list the other fasts. */
const NOT_TISHA_BAV = {
  any: [{ fastDay: false }, { fastDay: 'gedaliah' }, { fastDay: 'tevet' }, { fastDay: 'esther' }, { fastDay: 'tammuz' }],
} as const satisfies Condition;

/**
 * Havdalah at home ends Maariv after Shabbat, except when Yom Tov begins or Tisha B'Av begins (the
 * cup waits for the end of the fast: SA OC 556:1), and after a Yom Tov that ends into a weekday or
 * Chol HaMoed.
 */
const AFTER_SHABBAT_OR_YOM_TOV = {
  any: [{ motzaeiShabbat: true, isRestDay: false, ...NOT_TISHA_BAV }, { motzaeiYomTov: true }],
} as const satisfies Condition;

/** After Yom Tov, Havdalah is over wine alone (SA OC 491:1); after Yom Kippur, with a flame (624:3-4). */
const SPICES_OR_FLAME = {
  any: [{ motzaeiShabbat: true }, { motzaeiYomTov: 'yomKippur' }],
} as const satisfies Condition;

/** Full refs of the leaves `names` under the parent node `base` (Sefaria serves only leaves). */
const leaves = (base: string, names: string[]): string[] => names.map((n) => `${P}${base}, ${n}`);

function s(
  id: SiddurSectionId,
  titleEn: string,
  titleHe: string,
  ref: string,
  extra: Partial<SiddurSection> = {},
): SiddurSection {
  return { id, titleEn, titleHe, ref: P + ref, ...extra };
}

type Rules = Record<string, SegmentRule[]>;
const seg = (segment: number, to: number | undefined, when: Condition): SegmentRule =>
  to === undefined ? { segment, when } : { segment, to, when };

// Sefaria numbers the segments of each Amidah blessing differently in Shacharit, Minchah and
// Maariv (extra opening verses, notes and headings), so each service has its own table. Ranges
// include the small heading before an insert and the halachic note after it. Checked against
// the live text 2026-09-28; src/lib/__tests__/ashkenazRules.test.ts guards the numbering.
const SHACHARIT_RULES: Rules = {
  Patriarchs: [seg(4, 5, ASY)], // Zachreinu
  'Divine Might': [
    seg(2, 3, { rainPhrase: 'moridHatal' }),
    seg(4, 6, { rainPhrase: 'mashivHaruach' }),
    seg(8, 9, ASY), // Mi Chamocha
  ],
  'Holiness of God': [seg(3, 4, ASY)], // HaMelech HaKadosh
  Prosperity: [seg(2, 3, { rainRequest: 'tenBeracha' }), seg(4, 5, { rainRequest: 'tenTalUmatar' })],
  Justice: [seg(3, 4, ASY)], // HaMelech HaMishpat
  'Temple Service': [seg(2, 4, { yaalehVeyavo: true })],
  Thanksgiving: [
    seg(5, 6, { alHanissim: true }),
    seg(7, undefined, { alHanissim: 'chanukah' }),
    seg(8, undefined, { alHanissim: 'purim' }),
    seg(10, 11, ASY), // Uchtov
  ],
  Peace: [seg(2, 3, ASY)], // B'Sefer Chaim
};

const MINCHA_RULES: Rules = {
  ...SHACHARIT_RULES,
  // One extra opening verse ("Ki Shem Adonoy") shifts the Patriarchs by one.
  Patriarchs: [seg(5, 6, ASY)],
  // Nachem (2-3, heading and text with its own ending "מנחם ציון ובונה ירושלים") replaces the
  // regular ending (4) on Tisha B'Av only.
  'Rebuilding Jerusalem': [seg(2, 3, { fastDay: 'av' }), seg(4, undefined, NOT_TISHA_BAV)],
  'Response to Prayer': [seg(2, 3, { aneinu: true })],
  // Fast days replace Shalom Rav (1) with Sim Shalom (2).
  Peace: [seg(1, undefined, { aneinu: false }), seg(2, undefined, { aneinu: true }), seg(3, 4, ASY)],
};

const MAARIV_RULES: Rules = {
  ...SHACHARIT_RULES,
  Patriarchs: [seg(4, 5, ASY)],
  'Divine Might': [
    seg(2, 3, { rainPhrase: 'moridHatal' }),
    seg(4, 6, { rainPhrase: 'mashivHaruach' }),
    seg(8, 9, ASY),
  ],
  // Segment 1 is a chazan's note, 2 the opening line, 3 the regular ending.
  'Holiness of God': [seg(4, 5, ASY)],
  // Summer and winter wording are one segment each.
  Prosperity: [
    seg(2, undefined, { rainRequest: 'tenBeracha' }),
    seg(3, undefined, { rainRequest: 'tenTalUmatar' }),
  ],
  Justice: [seg(3, 4, ASY)],
  'Temple Service': [seg(2, 3, { yaalehVeyavo: true })],
  Thanksgiving: [
    seg(3, 4, { alHanissim: true }),
    seg(5, undefined, { alHanissim: 'chanukah' }),
    seg(6, undefined, { alHanissim: 'purim' }),
    seg(8, 9, ASY),
  ],
  Peace: [seg(2, 3, ASY)],
};

/** The Amidah's blessing nodes. `base` is e.g. "Weekday, Minchah, Amida" (sic). */
function amidah(
  base: string,
  rules: Rules,
  opts: { kedushah?: string; birkatKohanim?: boolean | Condition } = {},
): SiddurSection[] {
  const b = (id: SiddurSectionId, en: string, he: string, node: string) =>
    s(id, en, he, `${base}, ${node}`, rules[node] ? { segmentRules: rules[node] } : {});
  return [
    b('amidah', 'Amidah: Patriarchs', 'עמידה: אבות', 'Patriarchs'),
    b('amidahDivineMight', 'Divine Might', 'גבורות', 'Divine Might'),
    ...(opts.kedushah ? [b('amidahKedushah', 'Kedushah', 'קדושה', opts.kedushah)] : []),
    b('amidahHolinessOfGod', 'Holiness of God', 'קדושת השם', 'Holiness of God'),
    b('amidahKnowledge', 'Knowledge', 'דעת', 'Knowledge'),
    b('amidahRepentance', 'Repentance', 'תשובה', 'Repentance'),
    b('amidahForgiveness', 'Forgiveness', 'סליחה', 'Forgiveness'),
    b('amidahRedemption', 'Redemption', 'גאולה', 'Redemption'),
    b('amidahHealing', 'Healing', 'רפואה', 'Healing'),
    b('amidahProsperity', 'Prosperity', 'ברכת השנים', 'Prosperity'),
    b('amidahIngathering', 'Ingathering of Exiles', 'קיבוץ גלויות', 'Gathering the Exiles'),
    b('amidahJustice', 'Justice', 'משפט', 'Justice'),
    b('amidahAgainstEnemies', 'Against Enemies', 'ברכת המינים', 'Against Enemies'),
    b('amidahRighteous', 'The Righteous', 'צדיקים', 'The Righteous'),
    b('amidahJerusalem', 'Rebuilding Jerusalem', 'בניין ירושלים', 'Rebuilding Jerusalem'),
    b('amidahKingdomOfDavid', 'Kingdom of David', 'מלכות בית דוד', 'Kingdom of David'),
    b('amidahResponseToPrayer', 'Response to Prayer', 'שומע תפילה', 'Response to Prayer'),
    b('amidahTempleService', 'Temple Service', 'עבודה', 'Temple Service'),
    b('amidahThanksgiving', 'Thanksgiving', 'הודאה', 'Thanksgiving'),
    ...(opts.birkatKohanim
      ? [{
          ...b('amidahBirkatKohanim', 'Priestly Blessing', 'ברכת כהנים', 'Birkat Kohanim'),
          ...(typeof opts.birkatKohanim === 'object' ? { when: opts.birkatKohanim } : {}),
        }]
      : []),
    b('amidahPeace', 'Peace', 'שלום', 'Peace'),
    b('amidahConcluding', 'Concluding Passage', 'אלהי נצור', 'Concluding Passage'),
  ];
}

const TACHANUN = { tachanun: true } as const;
const MON_THU = [1, 4];

const PREP = 'Weekday, Shacharit, Preparatory Prayers, ';
const CONCL = 'Weekday, Shacharit, Concluding Prayers, ';
const RC = { roshChodesh: true } as const;
const RC_MUSAF = 'Festivals, Rosh Chodesh, Musaf Amidah for Rosh Chodesh';
/** The weekday psalm of the Levites: segment 1 is an intro note, then 3 segments a day. */
const SONG_OF_THE_DAY_RULES: SegmentRule[] = [0, 1, 2, 3, 4, 5].map((day) =>
  seg(2 + day * 3, 4 + day * 3, { weekdays: [day] }),
);

const shacharit: SiddurSection[] = [
  s('modehAni', 'Modeh Ani', 'מודה אני', PREP + 'Modeh Ani'),
  s('netilatYadayim', 'Washing the Hands', 'נטילת ידים', PREP + 'Netilat Yadayim'),
  s('asherYatzar', 'Asher Yatzar', 'אשר יצר', PREP + 'Asher Yatzar'),
  s('elokaiNeshama', 'Elokai Neshama', 'אלהי נשמה', PREP + 'Elokai Neshama'),
  s('tzitzit', 'Tzitzit', 'ציצית', PREP + 'Tzitzit'),
  s('torahBlessings', 'Torah Blessings', 'ברכות התורה', PREP + 'Torah Blessings'),
  s('torahStudy', 'Torah Study', 'לימוד תורה', PREP + 'Torah Study'),
  s('tallit', 'Putting on the Tallit', 'עטיפת טלית', PREP + 'Tallit'),
  s('tefillin', 'Putting on Tefillin', 'הנחת תפילין', PREP + 'Tefillin'),
  s('maTovu', 'Ma Tovu', 'מה טובו', PREP + 'Ma Tovu'),
  s('adonOlam', 'Adon Olam', 'אדון עולם', PREP + 'Adon Olam'),
  s('yigdal', 'Yigdal', 'יגדל', PREP + 'Yigdal'),
  s('morningBlessings', 'Morning Blessings', 'ברכות השחר', PREP + 'Morning Blessings'),
  s('akedah', 'The Binding of Isaac', 'העקדה', PREP + 'Akedah'),
  s('sovereigntyOfHeaven', 'Sovereignty of Heaven', 'לעולם יהא אדם', PREP + 'Sovereignty of Heaven'),
  s('offerings', 'Korbanot (Offerings)', 'קרבנות', PREP + 'Korbanot', {
    refs: leaves(PREP + 'Korbanot', [
      'Kiyor',
      'Terumat HaDeshen',
      'Korban HaTamid',
      'Ketoret',
      'Order of the Temple Service',
      'Laws of Sacrifices',
      'Baraita of Rabbi Yishmael',
      'Kaddish DeRabbanan',
    ]),
  }),
  s('pesukeiDezimra', 'Pesukei Dezimra', 'פסוקי דזמרה', 'Weekday, Shacharit, Pesukei Dezimra', {
    refs: leaves('Weekday, Shacharit, Pesukei Dezimra', [
      'Introductory Psalm',
      "Mourner's Kaddish",
      "Barukh She'amar",
      'Hodu',
      'Mizmor Letoda',
      'Yehi Chevod',
      'Ashrei',
      'Psalm 146',
      'Psalm 147',
      'Psalm 148',
      'Psalm 149',
      'Psalm 150',
      'Closing Verses',
      'Vayevarech David',
      'Ata Hu',
      'Az Yashir',
      'Yishtabach',
      'Psalm 130',
      'Half Kaddish',
    ]),
  }),
  s('shema', 'Shema and its Blessings', 'קריאת שמע וברכותיה', 'Weekday, Shacharit, Blessings of the Shema', {
    refs: leaves('Weekday, Shacharit, Blessings of the Shema', [
      'Barchu',
      'First Blessing before Shema',
      'Second Blessing before Shema',
      'Shema',
      'Blessing after Shema',
    ]),
  }),
  ...amidah('Weekday, Shacharit, Amidah', SHACHARIT_RULES, {
    kedushah: 'Kedushah',
    birkatKohanim: true,
  }),
  s('hallel', 'Hallel', 'הלל', 'Festivals, Rosh Chodesh, Hallel', {
    refs: leaves('Festivals, Rosh Chodesh, Hallel', [
      'Berakhah before the Hallel',
      'Psalm 113',
      'Psalm 114',
      'Psalm 115',
      'Psalm 116',
      'Psalm 117',
      'Psalm 118',
      'Berakhah after the Hallel',
    ]),
    hebrewOnly: true,
    // One pinned Hebrew source per leaf: Metsudah (CC-BY, credited by METSUDAH_ATTRIBUTION) under
    // its full Sefaria title here, and Daat (Public Domain) for the opening blessing, which
    // Metsudah lacks (checked on Sefaria 2026-09-29).
    versions: { he: METSUDAH_HALLEL_HE },
    refVersions: { [`${P}Festivals, Rosh Chodesh, Hallel, Berakhah before the Hallel`]: { he: DAAT_TITLE } },
    when: { hallel: true },
  }),
  s('avinuMalkeinu', 'Avinu Malkeinu', 'אבינו מלכנו', 'Weekday, Shacharit, Post Amidah, Avinu Malkenu', {
    // Ten Days and public fasts, when Tachanun is said; Friday Erev Yom Kippur (see `avinuMalkeinu`).
    when: { avinuMalkeinu: true },
  }),
  s(
    'vidui',
    'Vidui and the 13 Attributes',
    'וידוי וי"ג מידות',
    'Weekday, Shacharit, Post Amidah, Vidui and 13 Middot',
    {
      when: TACHANUN,
    },
  ),
  s(
    'tachanunMonThu',
    'Tachanun for Monday and Thursday',
    'והוא רחום',
    'Weekday, Shacharit, Post Amidah, Tachanun, For Monday and Thursday',
    {
      when: { ...TACHANUN, weekdays: MON_THU },
    },
  ),
  s(
    'nefilatApayim',
    'Nefilat Apayim',
    'נפילת אפים',
    'Weekday, Shacharit, Post Amidah, Tachanun, Nefilat Apayim',
    {
      when: TACHANUN,
    },
  ),
  s(
    'tachanunGodOfIsrael',
    'God of Israel',
    'ה׳ אלהי ישראל',
    'Weekday, Shacharit, Post Amidah, Tachanun, God of Israel',
    {
      when: { ...TACHANUN, weekdays: MON_THU },
    },
  ),
  s(
    'shomerYisrael',
    'Shomer Yisrael',
    'שומר ישראל',
    'Weekday, Shacharit, Post Amidah, Tachanun, Shomer Yisrael',
    {
      when: TACHANUN,
    },
  ),
  s('halfKaddish', 'Half Kaddish', 'חצי קדיש', 'Weekday, Shacharit, Post Amidah, Tachanun, Half Kaddish'),
  s('torahReading', 'Torah Reading', 'קריאת התורה', 'Weekday, Shacharit, Torah Reading', {
    // "Prayers for Welfare of the People" is in the index but has no text on Sefaria.
    refs: leaves('Weekday, Shacharit, Torah Reading', [
      'Removing the Torah from Ark, El Erech Appayim',
      'Removing the Torah from Ark, Vayehi Binsoa',
      'Removing the Torah from Ark, Berich Shmei',
      'Removing the Torah from Ark, Lekha Hashem',
      'Removing the Torah from Ark, Av Harachamim',
      'Removing the Torah from Ark, Vetigaleh Veteraeh',
      'Reading from Sefer, Birkat HaTorah',
      'Reading from Sefer, Birkat Hagomel',
      'Reading from Sefer, Half Kaddish',
      'Reading from Sefer, Raising the Torah',
      'Returning Sefer to Aron, Yehalelu',
      'Returning Sefer to Aron, LeDavid Mizmor',
      'Returning Sefer to Aron, Uvenucho Yomar',
    ]),
    // Mon/Thu, Rosh Chodesh and Chol HaMoed, Chanukah and Purim.
    when: {
      any: [{ weekdays: MON_THU }, { yaalehVeyavo: true }, { alHanissim: true }],
    },
  }),
  s('ashrei', 'Ashrei', 'אשרי', CONCL + 'Ashrei'),
  // Its own days, not Tachanun's: said on Lag BaOmer or Tu B'Av, omitted on Erev Pesach (MB 131:35).
  s('lamenatzeach', "Lamenatze'ach (Psalm 20)", 'למנצח', CONCL + "Lamenatze'ach", { when: { lamenatzeach: true } }),
  s('uvaLetzion', "U'va LeTzion", 'ובא לציון', CONCL + 'Uva Letzion'),
  // Half Kaddish, then the Rosh Chodesh Musaf Amidah (Daat Hebrew only on Sefaria).
  s('musafRoshChodesh', 'Musaf for Rosh Chodesh', 'מוסף לראש חודש', RC_MUSAF, {
    refs: [
      `${P}Kaddish, Half Kaddish`,
      ...leaves(RC_MUSAF, [
        'Avot',
        'Gevurot',
        'Kedushah, Kedushat HaShem',
        'Sanctity of the Day',
        'Avodah',
        'Hodayah',
        'Birkat Kohanim',
        'Peace',
        'Passages Ending Amidah',
      ]),
    ],
    hebrewOnly: true,
    versions: DAAT_HE,
    when: RC,
  }),
  s('kaddishShalem', 'Full Kaddish', 'קדיש שלם', CONCL + 'Kaddish Shalem'),
  s('aleinu', 'Aleinu', 'עלינו', CONCL + 'Alenu'),
  s('mournersKaddish', "Mourner's Kaddish", 'קדיש יתום', CONCL + "Mourner's Kaddish"),
  s('songOfTheDay', 'Song of the Day', 'שיר של יום', CONCL + 'Song of the Day', {
    segmentRules: SONG_OF_THE_DAY_RULES,
  }),
  s('barchiNafshi', 'Barchi Nafshi (Psalm 104)', 'ברכי נפשי', CONCL + 'Barchi Nafshi', { when: RC }),
  s('ledavid', 'LeDavid (Psalm 27)', 'לדוד ה׳ אורי', CONCL + 'LeDavid', { when: { ledavid: true } }),
  s('sixRemembrances', 'Six Remembrances', 'שש זכירות', 'Weekday, Shacharit, Post Service, Six Remembrances'),
  s(
    'thirteenPrinciples',
    'Thirteen Principles of Faith',
    'י״ג עיקרים',
    'Weekday, Shacharit, Post Service, Thirteen Principles',
  ),
];

const mincha: SiddurSection[] = [
  s('ashrei', 'Ashrei', 'אשרי', 'Weekday, Minchah, Ashrei'),
  s('halfKaddish', 'Half Kaddish', 'חצי קדיש', 'Kaddish, Half Kaddish', {
    hebrewOnly: true,
    versions: { he: 'Daat Siddur Ashkenaz' },
  }),
  // Sefaria spells this node "Amida" and its Kedushah "Keduasha".
  ...amidah('Weekday, Minchah, Amida', MINCHA_RULES, {
    kedushah: 'Keduasha',
    birkatKohanim: { aneinu: true },
  }),
  s(
    'avinuMalkeinu',
    'Avinu Malkeinu',
    'אבינו מלכנו',
    'Weekday, Minchah, Post Amidah, Avinu Malkenu',
    {
      when: { avinuMalkeinu: true },
    },
  ),
  // The Minchah Vidui and 13 Middot node has no text (live check 2026-09-29).
  s('tachanun', 'Tachanun', 'תחנון', 'Weekday, Minchah, Post Amidah, Tachanun', {
    refs: leaves('Weekday, Minchah, Post Amidah, Tachanun', ['Nefilat Appayim', 'Shomer Yisrael']),
    when: TACHANUN,
  }),
  s('kaddishShalem', 'Full Kaddish', 'קדיש שלם', 'Weekday, Minchah, Post Amidah, Kaddish Shalem'),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday, Minchah, Concluding Prayers, Alenu'),
  s(
    'mournersKaddish',
    "Mourner's Kaddish",
    'קדיש יתום',
    "Weekday, Minchah, Concluding Prayers, Mourner's Kaddish",
  ),
];

const maariv: SiddurSection[] = [
  s('vehuRachum', 'Vehu Rachum', 'והוא רחום', 'Weekday, Maariv, Vehu Rachum'),
  s('barchu', 'Barchu', 'ברכו', 'Weekday, Maariv, Barchu'),
  s(
    'shema',
    'Shema and its Blessings',
    'קריאת שמע וברכותיה',
    'Weekday, Maariv, Blessings of the Shema',
    {
      refs: leaves('Weekday, Maariv, Blessings of the Shema', [
        'First Blessing before Shema',
        'Second Blessing before Shema',
        'Shema',
        'First Blessing after Shema',
        'Second Blessing after Shema',
        'Third Blessing after Shema',
        'Half Kaddish',
      ]),
    },
  ),
  ...amidah('Weekday, Maariv, Amidah', MAARIV_RULES),
  s('kaddishShalem', 'Full Kaddish', 'קדיש שלם', 'Weekday, Maariv, Kaddish Shalem'),
  s(
    'viyehiNoam',
    'Viyehi Noam',
    'ויהי נעם',
    "Weekday, Maariv, Additions for Motza'ei Shabbat, Viyehi Noam",
    {
      // Skipped when Yom Tov falls in the coming week (Rema OC 295:1).
      when: { motzaeiShabbat: true, yomTovThisWeek: false },
    },
  ),
  s(
    'veyitenLekha',
    'Veyiten Lekha',
    'ויתן לך',
    "Weekday, Maariv, Additions for Motza'ei Shabbat, Veyiten Lekha",
    {
      // Said even when Viyehi Noam is skipped (Rema OC 295:1). Sefaria's only version is
      // Hebrew, licence unknown: the user chose to use it anyway (docs/PRODUCT.md, 2026-09-29).
      when: { motzaeiShabbat: true },
      hebrewOnly: true,
      versions: { he: VESHINANTAM_HE },
    },
  ),
  s('sefiratHaomer', 'Counting the Omer', 'ספירת העומר', 'Weekday, Maariv, Sefirat HaOmer', {
    when: { omer: true },
  }),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday, Maariv, Alenu'),
  s('mournersKaddish', "Mourner's Kaddish", 'קדיש יתום', "Weekday, Maariv, Mourner's Kaddish"),
  s('ledavid', 'LeDavid (Psalm 27)', 'לדוד ה׳ אורי', 'Weekday, Maariv, LeDavid', {
    when: { ledavid: true },
  }),
  // After Maariv, Havdalah over the cup at home (SA OC 294:1, 296:1), after Shabbat and after Yom Tov.
  s('havdalah', 'Havdalah at home, after Maariv', 'הבדלה בבית, אחרי ערבית', HAVDALAH_REF, {
    versions: DAAT_HE_CC0_EN,
    when: AFTER_SHABBAT_OR_YOM_TOV,
    // Daat segments: 13 spices, 15 flame (10, 12, 14, 16 are empty).
    segmentRules: [
      { segment: 13, when: { motzaeiShabbat: true }, quiet: true },
      { segment: 15, when: SPICES_OR_FLAME, quiet: true },
    ],
  }),
];

export const ASHKENAZ: SiddurContent = {
  nusach: 'ashkenaz',
  versions: ASHKENAZ_VERSIONS,
  services: {
    shacharit,
    mincha,
    maariv,
    kriatShemaAlHamita: [
      s(
        'kriatShemaAlHamita',
        'Bedtime Shema',
        'קריאת שמע על המיטה',
        "Weekday, Maariv, Keri'at Shema al Hamita",
      ),
    ],
    birkatHamazon: [s('birkatHamazon', 'Birkat HaMazon', 'ברכת המזון', 'Berachot, Birkat HaMazon')],
    meeinShalosh: [
      s(
        'meeinShalosh',
        "Me'ein Shalosh",
        'ברכה מעין שלוש',
        'Berachot, Birkat Hanehenin, Eating, Brachot Achronot, Al Hamichyah',
        {
          hebrewOnly: true,
          versions: DAAT_HE,
        },
      ),
    ],
    // The morning Asher Yatzar, NOT "Berachot, Asher Yatzar Etchem Badin" (cemetery blessing).
    asherYatzar: [
      s('asherYatzar', 'Asher Yatzar', 'אשר יצר', 'Weekday, Shacharit, Preparatory Prayers, Asher Yatzar'),
    ],
    // "Barachot" (sic) is Sefaria's spelling.
    brachotFood: [
      s(
        'brachot',
        'Blessings on Food',
        'ברכות הנהנין',
        'Berachot, Birkat Hanehenin, Eating, Barachot Rishonot',
        // English only for hand-washing and HaMotzi (segments 1-2), aligned; the rest Hebrew only.
        { versions: DAAT_HE_CC0_EN, enSegments: 2 },
      ),
    ],
    // Live checked 2026-09-29: Daat is Public Domain; Community Translation is CC0.
    boreiNefashot: [
      s(
        'boreiNefashot',
        'Borei Nefashot',
        'בורא נפשות',
        'Berachot, Birkat Hanehenin, Eating, Brachot Achronot, Borei Nefashot',
        { hebrewOnly: true, versions: { he: 'Daat Siddur Ashkenaz' } },
      ),
    ],
    brachotSights: [
      s(
        'brachotSights',
        'Blessings on Sights, Sounds and Smells',
        'ברכות הראייה, השמיעה והריח',
        'Berachot, Birkat Hanehenin, Blessings on Sights Sounds and Smells',
        { hebrewOnly: true, versions: { he: 'Daat Siddur Ashkenaz' } },
      ),
    ],
    havdalah: [s('havdalah', 'Havdalah', 'הבדלה', HAVDALAH_REF, { versions: DAAT_HE_CC0_EN })],
    birkatHalevana: [
      s('birkatHalevana', 'Kiddush Levana', 'קידוש לבנה', 'Weekday, Maariv, Birkat HaLevana'),
    ],
    chanukahLights: [
      s(
        'chanukahLights',
        'Blessings on Chanukah Candles',
        'ברכות נרות חנוכה',
        'Festivals, Chanukah, Service for Lighting Chanukah Candles, Blessings on Chanukah Candles',
        {
          versions: {
            he: 'Daat Siddur Ashkenaz',
            en: 'Sefaria Community Translation',
          },
        },
      ),
      s(
        'brachot',
        'Hanerot Hallalu and Maoz Tzur',
        'הנרות הללו ומעוז צור',
        'Festivals, Chanukah, Service for Lighting Chanukah Candles',
        {
          refs: leaves('Festivals, Chanukah, Service for Lighting Chanukah Candles', [
            'Hanerot Hallalu',
            'Maoz Tzur',
          ]),
          versions: {
            he: 'Daat Siddur Ashkenaz',
            en: 'The Standard Prayer Book, tr. by Simeon Singer, [1915]',
          },
          // Singer does not translate the last stanza of Maoz Tzur (checked 2026-09-29).
          enSegments: 25,
        },
      ),
    ],
    tefilatHaderech: [
      s('tefilatHaderech', 'Tefilat HaDerech', 'תפילת הדרך', 'Berachot, Tefillat HaDerech', {
        versions: DAAT_HE_CC0_EN,
        // English only for the prayer itself (segment 1); the verses after it are Hebrew only.
        enSegments: 1,
      }),
    ],
  },
};
