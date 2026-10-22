import { resolveService, type ResolvedSection } from '../siddur';
import type { SiddurFlags } from '../siddurFlags';
import { basicRow, buildRows, flagsService, flattenText, segmentRange, specialToday, withRepetition, type SiddurRow } from '../siddurReader';
import type { Segment } from '../siddurText';
import musafSamples from './fixtures/siddur-musaf-samples.json';
import samples from './fixtures/siddur-rule-samples.json';

const plain: SiddurFlags = {
  yaalehVeyavo: false,
  yaalehOccasion: null,
  alHanissim: null,
  hallel: null,
  hallelBracha: false,
  tachanun: true,
  lamenatzeach: true,
  avinuMalkeinu: false,
  rainPhrase: 'moridHatal',
  rainRequest: 'tenBeracha',
  aseretYemeiTeshuva: false,
  aneinu: false,
  omerDay: null,
  isRestDay: false,
  roshChodesh: false,
  cholHamoed: false,
  ledavid: false,
  sukkot: false,
  fastDay: null,
  motzaeiShabbat: false,
  motzaeiYomTov: null,
  yomTovThisWeek: false,
};
const TUE = 2;
const MON = 1;

const temple = (f: SiddurFlags): ResolvedSection =>
  resolveService('ashkenaz', 'shacharit', f, TUE).find((r) => r.section.id === 'amidahTempleService')!;

describe('flagsService', () => {
  it('maps every siddur service to a flags service', () => {
    expect(flagsService('mincha')).toBe('mincha');
    expect(flagsService('kriatShemaAlHamita')).toBe('maariv');
    expect(flagsService('meeinShalosh')).toBe('birkatHamazon');
    expect(flagsService('asherYatzar')).toBe('shacharit');
    expect(flagsService('boreiNefashot')).toBe('birkatHamazon');
    expect(flagsService('brachotSights')).toBe('shacharit');
    expect(flagsService('havdalah')).toBe('maariv');
    expect(flagsService('birkatHalevana')).toBe('maariv');
    expect(flagsService('chanukahLights')).toBe('maariv');
  });
});

describe('specialToday', () => {
  it('is false for the weekday routine and true for special days', () => {
    expect(specialToday(undefined, plain, TUE)).toBe(false);
    expect(specialToday({ tachanun: true }, plain, TUE)).toBe(false);
    expect(specialToday({ tachanun: true, weekdays: [MON] }, plain, MON)).toBe(false);
    expect(specialToday({ hallel: true }, plain, TUE)).toBe(false);
    expect(specialToday({ hallel: true }, { ...plain, hallel: 'full' }, TUE)).toBe(true);
    const torah = { any: [{ weekdays: [MON] }, { yaalehVeyavo: true }] };
    expect(specialToday(torah, plain, MON)).toBe(false);
    expect(specialToday(torah, { ...plain, yaalehVeyavo: true }, TUE)).toBe(true);
    // Rosh Chodesh and Chol HaMoed are special; LeDavid's Elul season is routine.
    expect(specialToday({ roshChodesh: true }, { ...plain, roshChodesh: true }, TUE)).toBe(true);
    expect(specialToday({ roshChodesh: false }, plain, TUE)).toBe(false);
    expect(specialToday({ cholHamoed: true }, { ...plain, cholHamoed: true }, TUE)).toBe(true);
    expect(specialToday({ ledavid: true }, { ...plain, ledavid: true }, TUE)).toBe(false);
  });
});

describe('buildRows', () => {
  const text = {
    // Shaped like Sefaria's Temple Service: 2-4 are the Rosh Chodesh heading, insert and note.
    he: ['<b>רְצֵה</b> יְהֹוָה', 'בראש חדש אומרים זה:', 'יַעֲלֶה וְיָבֹא', 'שכח ולא אמר', 'וְתֶחֱזֶֽינָה'],
    en: ['Be pleased', 'On Rosh Chodesh:', "Ya'aleh V'Yavo", 'If you forgot', 'May our eyes'],
  };
  const opts = { nikud: true, kabbalisticName: false };

  it("drops Ya'aleh V'Yavo on an ordinary day and marks it on Rosh Chodesh", () => {
    expect(buildRows(text, temple(plain), opts).map((r) => r.index)).toEqual([1, 5]);
    const rc = buildRows(text, temple({ ...plain, yaalehVeyavo: true }), opts);
    expect(rc.map((r) => [r.index, r.insert])).toEqual([
      [1, false],
      [2, true],
      [3, true],
      [4, true],
      [5, false],
    ]);
  });

  it('strips nikud and normalises the Name on request', () => {
    const k = { he: ['יֹהֵוָהֵ'], en: [] };
    const r = temple(plain);
    expect(buildRows(k, r, opts)[0].he!.runs[0].text).toBe('יְהֹוָה');
    expect(buildRows(k, r, { ...opts, kabbalisticName: true })[0].he!.runs[0].text).toBe('יֹהֵוָהֵ');
    expect(buildRows(text, r, { ...opts, nikud: false })[0].he!.runs[0].text).toBe('רצה');
  });

  it('ignores English for Hebrew-only sections', () => {
    const r = temple(plain);
    const heOnly = { ...r, section: { ...r.section, hebrewOnly: true } };
    expect(buildRows(text, heOnly, opts).every((x) => x.en === null)).toBe(true);
  });

  it('shows no English past a section\'s checked English segments (enSegments)', () => {
    const r = temple({ ...plain, yaalehVeyavo: true });
    const short = { ...r, section: { ...r.section, enSegments: 2 } };
    expect(buildRows(text, short, opts).map((x) => [x.index, x.en !== null])).toEqual([
      [1, true],
      [2, true],
      [3, false],
      [4, false],
      [5, false],
    ]);
  });
});

describe('helpers', () => {
  it('flattens nested text and parses segment refs', () => {
    expect(flattenText([['a', ['b']], 'c', 3])).toEqual(['a', 'b', 'c']);
    expect(segmentRange('X, Morning Blessings 5')).toEqual({ node: 'X, Morning Blessings', from: 5, to: 5 });
    expect(segmentRange('X 3-4')).toEqual({ node: 'X', from: 3, to: 4 });
    expect(segmentRange('X, Amidah')).toBeNull();
  });
});

describe('basicRow', () => {
  const seg = (kind: Segment['kind'], runs: Segment['runs'], footnotes: string[] = []): Segment => ({
    kind,
    runs,
    footnotes,
  });
  const small = (t: string) => seg('note', [{ text: t, style: 'instruction' }]);
  const plainSeg = (t: string, footnotes: string[] = []) => seg('text', [{ text: t, style: 'normal' }], footnotes);
  const row = (he: Segment | null, en: Segment | null, insert = false): SiddurRow => ({
    key: 'k-1',
    index: 1,
    he,
    en,
    insert,
  });

  it('hides a halachic note on both sides', () => {
    expect(basicRow(row(small('כשאומר מודים כורע'), small('At the words We are thankful, bend forward')))).toBeNull();
  });

  it('keeps prayer text without its footnotes', () => {
    const out = basicRow(row(plainSeg('מודים אנחנו לך', ['f']), plainSeg('We are thankful', ['g'])));
    expect(out?.he?.footnotes).toEqual([]);
    expect(out?.en?.footnotes).toEqual([]);
    expect(out?.en?.runs[0].text).toBe('We are thankful');
  });

  it('keeps small-print Hebrew whose English is prayer text', () => {
    const out = basicRow(row(small('ברוך שם כבוד מלכותו'), plainSeg('Blessed be His Name')));
    expect(out?.he).toEqual(plainSeg('ברוך שם כבוד מלכותו'));
  });

  it("keeps today's small-print insert with no English, but not an untranslated note", () => {
    expect(basicRow(row(small('עננו אבינו עננו'), null, true))?.he?.kind).toBe('text');
    expect(basicRow(row(small('בחזרת הש"ץ אומרים'), null))).toBeNull();
  });

  it('drops bracketed and mostly-italic English directions', () => {
    expect(basicRow(row(small('בקיץ:'), plainSeg('[In Summer]')))).toBeNull();
    const mixed = seg('text', [
      { text: 'When reciting the prayer you must adhere to these rules', style: 'instruction' },
      { text: 'Kuzari', style: 'normal' },
    ]);
    expect(basicRow(row(small('המתפלל צריך שיכוין'), mixed))).toBeNull();
  });

  it('keeps headings', () => {
    const h = seg('heading', [{ text: 'Amidah', style: 'heading' }]);
    expect(basicRow(row(null, h))?.en).toEqual(h);
  });
});

describe('Edot Shema and Kaddish in basic mode (real Sefaria segments, no English)', () => {
  const shema = resolveService('edot', 'shacharit', plain, TUE).find((r) => r.section.id === 'shema')!;
  const text = {
    he: [
      '<small>קדושת יוצר צריך לאמרה מיושב ואם היה עומד צריך שישב <small>(בא"ח שמות ה"ב)</small></small> ',
      '<b>שְׁמַ֖<big>ע</big> יִשְׂרָאֵ֑ל יְהֹוָ֥ה אֱלֹהֵ֖ינוּ יְהֹוָ֥ה ׀ אֶחָֽ<big>ד</big></b>',
      '<small><small>בלחש:</small> בָּרוּךְ, שֵׁם כְּבוֹד מַלְכוּתוֹ, לְעוֹלָם וָעֶד:</small> ',
      '<small><b>יִתְגַּדַּל</b> וְיִתְקַדַּשׁ שְׁמֵהּ רַבָּא. <small>[אָמֵן]</small> בְּעָלְמָא דִּי בְרָא',
    ],
    en: [],
  };

  it('keeps Baruch Shem right after Shema Yisrael and the Kaddish as prayer text; drops the note', () => {
    const rows = buildRows(text, shema, { nikud: true, kabbalisticName: false });
    expect(rows.map((r) => r.he?.kind)).toEqual(['note', 'text', 'text', 'text']);
    const basic = rows.map(basicRow).filter((r): r is SiddurRow => r !== null);
    expect(basic.map((r) => r.index)).toEqual([2, 3, 4]);
    expect(basic[1].he?.runs.map((r) => r.style)).toEqual(['instruction', 'normal']);
    expect(basic[2].he?.runs.map((r) => r.style)).toEqual(['bold', 'normal', 'instruction', 'normal']);
  });
});

describe('withRepetition (real Sefaria segments)', () => {
  const SAMPLES = samples as unknown as Record<string, string[]>;
  /** Each Amidah section's rows set apart, as `segment:kind`, with `<` on the first and `>` on the last. */
  const marked = (nusach: 'ashkenaz' | 'edot', service: 'shacharit' | 'mincha' | 'maariv', f: SiddurFlags = plain) =>
    Object.fromEntries(
      resolveService(nusach, service, f, TUE)
        .filter((r) => r.include && SAMPLES[r.section.ref])
        .map((r) => {
          const rows = withRepetition(
            buildRows({ he: SAMPLES[r.section.ref], en: [] }, r, { nikud: true, kabbalisticName: false }),
            r.section.id,
          );
          const tag = (x: SiddurRow) => `${x.repetitionStart ? '<' : ''}${x.index}:${x.repetition}${x.repetitionEnd ? '>' : ''}`;
          return [r.section.id, rows.filter((x) => x.repetition).map(tag)];
        })
        .filter(([, v]) => v.length),
    );

  it('sets apart Modim DeRabbanan in the Ashkenaz Thanksgiving, not in Maariv (no repetition)', () => {
    expect(marked('ashkenaz', 'shacharit')).toEqual({ amidahThanksgiving: ['<3:modim', '4:modim>'] });
    expect(marked('ashkenaz', 'mincha')).toEqual({ amidahThanksgiving: ['<3:modim', '4:modim>'] });
    expect(marked('ashkenaz', 'maariv')).toEqual({});
  });

  it('sets apart Kedushah, Modim DeRabbanan and Birkat Kohanim (Mincha: on a fast) in Edot', () => {
    /** Birkat Kohanim's segments `from`-`to` (the plain weekday hides none of them). */
    const bk = (from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => {
        const n = from + i;
        return `${n === from ? '<' : ''}${n}:birkatKohanim${n === to ? '>' : ''}`;
      });
    const kedushah = ['<7:kedushah', '8:kedushah', '9:kedushah>'];
    expect(marked('edot', 'shacharit')).toEqual({ amidah: [...kedushah, '<43:modim', '44:modim', '45:modim>', ...bk(51, 65)] });
    expect(marked('edot', 'mincha')).toEqual({ amidah: ['<7:kedushah', '8:kedushah>', '<45:modim>'] });
    const fast = { ...plain, aneinu: true, fastDay: 'tevet' as const };
    expect(marked('edot', 'mincha', fast)).toEqual({ amidah: ['<7:kedushah', '8:kedushah>', '<45:modim>', ...bk(51, 63)] });
    expect(marked('edot', 'maariv')).toEqual({});
  });

  it('marks the Ashkenaz Kedushah section as one block', () => {
    const r = resolveService('ashkenaz', 'mincha', plain, TUE).find((x) => x.section.id === 'amidahKedushah')!;
    const rows = withRepetition(
      buildRows(
        { he: ['<small>קהל וחזן:</small>', '<b>נְקַדֵּשׁ</b> אֶת־שִׁמְךָ בָּעוֹלָם', '<b>קָדוֹשׁ קָדוֹשׁ קָדוֹשׁ</b>'], en: [] },
        r,
        { nikud: true, kabbalisticName: false },
      ),
      r.section.id,
    );
    expect(rows.map((x) => `${x.repetitionStart ? '<' : ''}${x.repetition}${x.repetitionEnd ? '>' : ''}`)).toEqual([
      '<kedushah',
      'kedushah',
      'kedushah>',
    ]);
  });

  it('sets apart Kedushah, Modim DeRabbanan and Birkat Kohanim in the Rosh Chodesh Musaf', () => {
    const rc = { ...plain, roshChodesh: true, yaalehVeyavo: true, tachanun: false };
    const musaf = (nusach: 'ashkenaz' | 'edot') => {
      const r = resolveService(nusach, 'shacharit', rc, TUE).find((x) => x.section.id === 'musafRoshChodesh')!;
      const rows = withRepetition(
        buildRows({ he: musafSamples[nusach], en: [] }, r, { nikud: true, kabbalisticName: false }),
        r.section.id,
      );
      return rows.filter((x) => x.repetition).map((x) => `${x.repetitionStart ? '<' : ''}${x.index}:${x.repetition}${x.repetitionEnd ? '>' : ''}`);
    };
    const span = (from: number, to: number, kind: string, skip: number[] = []) =>
      Array.from({ length: to - from + 1 }, (_, i) => from + i)
        .filter((n) => !skip.includes(n))
        .map((n) => `${n === from ? '<' : ''}${n}:${kind}${n === to ? '>' : ''}`);
    // Ashkenaz (Daat): the note "בחזרת הש"ץ אומרים כאן קדושה" (13) up to "אתה קדוש" (24); 20, 23,
    // 38 and 70 are empty segments.
    expect(musaf('ashkenaz')).toEqual([
      ...span(13, 22, 'kedushah', [20]),
      '<39:modim',
      '40:modim>',
      ...span(52, 71, 'birkatKohanim', [70]),
    ]);
    // Edot: Keter (8), Modim DeRabbanan (17), and Birkat Kohanim from its heading (22) to Sim Shalom.
    expect(musaf('edot')).toEqual(['<8:kedushah>', '<17:modim>', ...span(22, 34, 'birkatKohanim')]);
  });

  it('marks a whole Ashkenaz Birkat Kohanim section as one block', () => {
    const r = resolveService('ashkenaz', 'shacharit', plain, TUE).find((x) => x.section.id === 'amidahBirkatKohanim')!;
    const rows = withRepetition(
      buildRows({ he: ['<small>שליח ציבור:</small>', 'יְבָרֶכְךָ יְהֹוָה וְיִשְׁמְרֶךָ:'], en: [] }, r, { nikud: true, kabbalisticName: false }),
      r.section.id,
    );
    expect(rows.map((x) => [x.repetition, !!x.repetitionStart, !!x.repetitionEnd])).toEqual([
      ['birkatKohanim', true, false],
      ['birkatKohanim', false, true],
    ]);
  });
});
