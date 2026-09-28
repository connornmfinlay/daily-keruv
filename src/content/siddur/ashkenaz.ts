// Nusach Ashkenaz weekday siddur structure on Sefaria (`Siddur Ashkenaz`).
// Refs and insert segments: .work/research/sefaria.md §C. Inserts are by 1-based segment
// number within each Amidah blessing node (the same in Shacharit, Mincha and Maariv).
import type { SiddurContent, SiddurSection, SiddurSectionId } from '@/lib/siddur';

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

/**
 * Sections whose Hebrew is only in the Daat version on Sefaria, not Metsudah (research §B/§C).
 * '' asks Sefaria for its default Hebrew, which for these nodes is Daat (PD).
 * NOTE: verify the exact Daat versionTitle and pin it here instead of ''.
 */
const DAAT_HE = { he: '' } as const;
/** Daat Hebrew with the Sefaria Community Translation (CC0) English (research §C). */
const DAAT_HE_CC0_EN = { he: '', en: 'Sefaria Community Translation' } as const;

const ASY = { aseretYemeiTeshuva: true } as const;

function s(
  id: SiddurSectionId,
  titleEn: string,
  titleHe: string,
  ref: string,
  extra: Partial<SiddurSection> = {},
): SiddurSection {
  return { id, titleEn, titleHe, ref: P + ref, ...extra };
}

/** The Amidah's blessing nodes. `base` is e.g. "Weekday, Minchah, Amida" (sic). */
function amidah(base: string, opts: { kedushah?: string; aneinu?: boolean } = {}): SiddurSection[] {
  const b = (id: SiddurSectionId, en: string, he: string, node: string, extra = {}) =>
    s(id, en, he, `${base}, ${node}`, extra);
  return [
    b('amidah', 'Amidah: Patriarchs', 'עמידה: אבות', 'Patriarchs', {
      segmentRules: [{ segment: 4, when: ASY }], // Zachreinu
    }),
    b('amidahDivineMight', 'Divine Might', 'גבורות', 'Divine Might', {
      segmentRules: [
        { segment: 3, when: { rainPhrase: 'moridHatal' } },
        { segment: 5, when: { rainPhrase: 'mashivHaruach' } },
        { segment: 8, when: ASY }, // Mi Chamocha
      ],
    }),
    ...(opts.kedushah ? [b('amidahKedushah', 'Kedushah', 'קדושה', opts.kedushah)] : []),
    b('amidahHolinessOfGod', 'Holiness of God', 'קדושת השם', 'Holiness of God', {
      segmentRules: [{ segment: 3, when: ASY }], // HaMelech HaKadosh
    }),
    b('amidahKnowledge', 'Knowledge', 'דעת', 'Knowledge'),
    b('amidahRepentance', 'Repentance', 'תשובה', 'Repentance'),
    b('amidahForgiveness', 'Forgiveness', 'סליחה', 'Forgiveness'),
    b('amidahRedemption', 'Redemption', 'גאולה', 'Redemption'),
    b('amidahHealing', 'Healing', 'רפואה', 'Healing'),
    b('amidahProsperity', 'Prosperity', 'ברכת השנים', 'Prosperity', {
      segmentRules: [{ segment: 5, when: { rainRequest: 'tenTalUmatar' } }],
    }),
    b('amidahIngathering', 'Ingathering of Exiles', 'קיבוץ גלויות', 'Ingathering of Exiles'),
    b('amidahJustice', 'Justice', 'משפט', 'Justice', {
      segmentRules: [{ segment: 3, when: ASY }], // HaMelech HaMishpat
    }),
    b('amidahAgainstEnemies', 'Against Enemies', 'ברכת המינים', 'Against Enemies'),
    b('amidahRighteous', 'The Righteous', 'צדיקים', 'The Righteous'),
    b('amidahJerusalem', 'Rebuilding Jerusalem', 'בניין ירושלים', 'Rebuilding Jerusalem'),
    b('amidahKingdomOfDavid', 'Kingdom of David', 'מלכות בית דוד', 'Kingdom of David'),
    b('amidahResponseToPrayer', 'Response to Prayer', 'שומע תפילה', 'Response to Prayer', {
      ...(opts.aneinu ? { segmentRules: [{ segment: 3, when: { aneinu: true } }] } : {}),
    }),
    b('amidahTempleService', 'Temple Service', 'עבודה', 'Temple Service', {
      segmentRules: [{ segment: 3, when: { yaalehVeyavo: true } }],
    }),
    b('amidahThanksgiving', 'Thanksgiving', 'הודאה', 'Thanksgiving', {
      segmentRules: [
        { segment: 6, when: { alHanissim: true } },
        { segment: 7, when: { alHanissim: 'chanukah' } },
        { segment: 8, when: { alHanissim: 'purim' } },
        { segment: 10, when: ASY }, // Uchtov
      ],
    }),
    b('amidahPeace', 'Peace', 'שלום', 'Peace', {
      segmentRules: [{ segment: 2, when: ASY }], // B'Sefer Chaim
    }),
    b('amidahConcluding', 'Concluding Passage', 'אלהי נצור', 'Concluding Passage'),
  ];
}

const TACHANUN = { tachanun: true } as const;
const MON_THU = [1, 4];

const shacharit: SiddurSection[] = [
  s('tzitzit', 'Tzitzit', 'ציצית', 'Weekday, Shacharit, Preparatory Prayers, Tzitzit'),
  s(
    'asherYatzar',
    'Asher Yatzar',
    'אשר יצר',
    'Weekday, Shacharit, Preparatory Prayers, Asher Yatzar',
  ),
  s(
    'torahBlessings',
    'Torah Blessings',
    'ברכות התורה',
    'Weekday, Shacharit, Preparatory Prayers, Torah Blessings',
  ),
  s(
    'elokaiNeshama',
    'Elokai Neshama',
    'אלהי נשמה',
    'Weekday, Shacharit, Preparatory Prayers, Elokai Neshama',
  ),
  s(
    'morningBlessings',
    'Morning Blessings',
    'ברכות השחר',
    'Weekday, Shacharit, Preparatory Prayers, Morning Blessings',
  ),
  s('pesukeiDezimra', 'Pesukei Dezimra', 'פסוקי דזמרה', 'Weekday, Shacharit, Pesukei Dezimra'),
  s(
    'shema',
    'Shema and its Blessings',
    'קריאת שמע וברכותיה',
    'Weekday, Shacharit, Blessings of the Shema',
  ),
  ...amidah('Weekday, Shacharit, Amidah', { kedushah: 'Kedushah' }),
  s('hallel', 'Hallel', 'הלל', 'Festivals, Rosh Chodesh, Hallel', {
    hebrewOnly: true,
    versions: DAAT_HE,
    when: { hallel: true },
  }),
  s(
    'avinuMalkeinu',
    'Avinu Malkeinu',
    'אבינו מלכנו',
    'Weekday, Shacharit, Post Amidah, Avinu Malkenu',
    {
      when: { ...ASY, ...TACHANUN },
    },
  ),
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
  s(
    'halfKaddish',
    'Half Kaddish',
    'חצי קדיש',
    'Weekday, Shacharit, Post Amidah, Tachanun, Half Kaddish',
  ),
  s('torahReading', 'Torah Reading', 'קריאת התורה', 'Weekday, Shacharit, Torah Reading', {
    // Mon/Thu, Rosh Chodesh and Chol HaMoed, Chanukah and Purim.
    when: {
      any: [{ weekdays: MON_THU }, { yaalehVeyavo: true }, { alHanissim: true }],
    },
  }),
  s('ashrei', 'Ashrei', 'אשרי', 'Weekday, Shacharit, Concluding Prayers, Ashrei'),
  s(
    'uvaLetzion',
    "U'va LeTzion",
    'ובא לציון',
    'Weekday, Shacharit, Concluding Prayers, Uva Letzion',
  ),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday, Shacharit, Concluding Prayers, Alenu'),
];

const mincha: SiddurSection[] = [
  s('ashrei', 'Ashrei', 'אשרי', 'Weekday, Minchah, Ashrei'),
  // Sefaria spells this node "Amida" and its Kedushah "Keduasha".
  ...amidah('Weekday, Minchah, Amida', { kedushah: 'Keduasha', aneinu: true }),
  s('tachanun', 'Tachanun', 'תחנון', 'Weekday, Minchah, Post Amidah, Tachanun', { when: TACHANUN }),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday, Minchah, Concluding Prayers, Alenu'),
];

const maariv: SiddurSection[] = [
  s(
    'shema',
    'Shema and its Blessings',
    'קריאת שמע וברכותיה',
    'Weekday, Maariv, Blessings of the Shema',
  ),
  ...amidah('Weekday, Maariv, Amidah'),
  s('sefiratHaomer', 'Counting the Omer', 'ספירת העומר', 'Weekday, Maariv, Sefirat HaOmer', {
    when: { omer: true },
  }),
  s('aleinu', 'Aleinu', 'עלינו', 'Weekday, Maariv, Alenu'),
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
      s(
        'asherYatzar',
        'Asher Yatzar',
        'אשר יצר',
        'Weekday, Shacharit, Preparatory Prayers, Asher Yatzar',
      ),
    ],
    // "Barachot" (sic) is Sefaria's spelling.
    brachotFood: [
      s(
        'brachot',
        'Blessings on Food',
        'ברכות הנהנין',
        'Berachot, Birkat Hanehenin, Eating, Barachot Rishonot',
        { versions: DAAT_HE_CC0_EN },
      ),
    ],
    tefilatHaderech: [
      s('tefilatHaderech', 'Tefilat HaDerech', 'תפילת הדרך', 'Berachot, Tefillat HaDerech', {
        versions: DAAT_HE_CC0_EN,
      }),
    ],
  },
};
