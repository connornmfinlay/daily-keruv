import { resolveService, type ResolvedSection } from '../siddur';
import type { SiddurFlags } from '../siddurFlags';
import { buildRows, flagsService, flattenText, segmentRange, specialToday } from '../siddurReader';

const plain: SiddurFlags = {
  yaalehVeyavo: false,
  alHanissim: null,
  hallel: null,
  hallelBracha: false,
  tachanun: true,
  rainPhrase: 'moridHatal',
  rainRequest: 'tenBeracha',
  aseretYemeiTeshuva: false,
  aneinu: false,
  omerDay: null,
  isRestDay: false,
  roshChodesh: false,
  cholHamoed: false,
  ledavid: false,
  fastDay: null,
  motzaeiShabbat: false,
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
