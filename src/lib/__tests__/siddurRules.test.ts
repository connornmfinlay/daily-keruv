import { normaliseHe, resolveService, siddurContent, type Nusach, type ServiceId } from '../siddur';
import type { SiddurFlags } from '../siddurFlags';
import samples from './fixtures/siddur-rule-samples.json';

// Real Sefaria segments (see the fixture's _note): the rules must hide exactly the inserts that
// do not apply today and never core text.
const SAMPLES = samples as unknown as Record<string, string[]>;

const summer: SiddurFlags = {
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
const winter: SiddurFlags = {
  ...summer,
  rainPhrase: 'mashivHaruach',
  rainRequest: 'tenTalUmatar',
};

/** Hidden segment numbers per section (by ref, without the nusach name and, for Ashkenaz, "Weekday, <service>"), for one day. */
function hidden(nusach: Nusach, service: ServiceId, f: SiddurFlags): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const r of resolveService(nusach, service, f, 2)) {
    const he = SAMPLES[r.section.ref];
    if (!he || !r.segmentFilter || !r.include) continue;
    const gone = he.map((h, i) => (r.segmentFilter!(i + 1, h) ? 0 : i + 1)).filter(Boolean);
    if (gone.length)
      out[
        r.section.ref
          .split(', ')
          .slice(nusach === 'ashkenaz' ? 3 : 1)
          .join(', ')
      ] = gone;
  }
  return out;
}

const CORE = [
  'ברוך אתה יהוה אלהינו ואלהי אבותינו',
  'אתה גבור',
  'מכלכל חיים',
  'ונאמן אתה',
  'אתה קדוש ושמך',
  'ברוך אתה יהוה האל הקדוש',
  'השיבה שופטינו',
  'ברוך אתה יהוה מלך אהב צדקה',
  'רצה יהוה',
  'ותחזינה עינינו',
  'מודים אנחנו לך',
  'ועלכלם',
  'ועל כלם',
  'וכל החיים',
  'ברוך אתה יהוה המברך',
];

describe('Ashkenaz Amidah rules on real Sefaria segments', () => {
  it('hides only inserts on an ordinary summer weekday, per service', () => {
    expect(hidden('ashkenaz', 'shacharit', summer)).toEqual({
      'Amidah, Patriarchs': [4, 5],
      'Amidah, Divine Might': [4, 5, 6, 8, 9],
      'Amidah, Holiness of God': [3, 4],
      'Amidah, Prosperity': [4, 5],
      'Amidah, Justice': [3, 4],
      'Amidah, Temple Service': [2, 3, 4],
      'Amidah, Thanksgiving': [5, 6, 7, 8, 10, 11],
      'Amidah, Peace': [2, 3],
      // A Tuesday: only the intro note (1) and Tuesday's psalm (8-10) stay.
      'Concluding Prayers, Song of the Day': [2, 3, 4, 5, 6, 7, 11, 12, 13, 14, 15, 16, 17, 18, 19],
    });
    expect(hidden('ashkenaz', 'mincha', summer)).toEqual({
      'Amida, Patriarchs': [5, 6],
      'Amida, Divine Might': [4, 5, 6, 8, 9],
      'Amida, Holiness of God': [3, 4],
      'Amida, Prosperity': [4, 5],
      'Amida, Justice': [3, 4],
      'Amida, Rebuilding Jerusalem': [2, 3],
      'Amida, Response to Prayer': [2, 3],
      'Amida, Temple Service': [2, 3, 4],
      'Amida, Thanksgiving': [5, 6, 7, 8, 10, 11],
      'Amida, Peace': [2, 3, 4],
    });
    expect(hidden('ashkenaz', 'maariv', summer)).toEqual({
      'Amidah, Patriarchs': [4, 5],
      'Amidah, Divine Might': [4, 5, 6, 8, 9],
      'Amidah, Holiness of God': [4, 5],
      'Amidah, Prosperity': [3],
      'Amidah, Justice': [3, 4],
      'Amidah, Temple Service': [2, 3],
      'Amidah, Thanksgiving': [3, 4, 5, 6, 8, 9],
      'Amidah, Peace': [2, 3],
    });
  });

  it('swaps the summer and winter wording, and shows the fast-day Sim Shalom at Mincha', () => {
    expect(hidden('ashkenaz', 'maariv', winter)['Amidah, Prosperity']).toEqual([2]);
    expect(hidden('ashkenaz', 'mincha', winter)['Amida, Divine Might']).toEqual([2, 3, 8, 9]);
    const fast = { ...summer, aneinu: true };
    expect(hidden('ashkenaz', 'mincha', fast)['Amida, Peace']).toEqual([1, 3, 4]);
    expect(hidden('ashkenaz', 'mincha', fast)['Amida, Response to Prayer']).toBeUndefined();
    expect(hidden('ashkenaz', 'mincha', { ...fast, fastDay: 'tammuz' })['Amida, Rebuilding Jerusalem']).toEqual([2, 3]);
  });

  it("shows Nachem and its ending instead of the regular ending only on Tisha B'Av", () => {
    const av = { ...summer, aneinu: true, fastDay: 'av' as const };
    expect(hidden('ashkenaz', 'mincha', av)['Amida, Rebuilding Jerusalem']).toEqual([4]);
  });

  it.each([
    ['ordinary summer', summer],
    ['ordinary winter', winter],
    [
      'Rosh Chodesh, Chanukah and the Ten Days',
      {
        ...summer,
        yaalehVeyavo: true,
        alHanissim: 'chanukah' as const,
        aseretYemeiTeshuva: true,
        aneinu: true,
      },
    ],
  ])('never hides core text (%s)', (_name, f) => {
    for (const service of ['shacharit', 'mincha', 'maariv'] as const) {
      for (const section of siddurContent('ashkenaz').services[service]) {
        const he = SAMPLES[section.ref];
        const r = resolveService('ashkenaz', service, f, 2).find((x) => x.section === section)!;
        if (!he || !r.segmentFilter) continue;
        he.forEach((h, i) => {
          const text = normaliseHe(h);
          if (CORE.some((c) => text.startsWith(c))) {
            // The Ten Days swap the closing of two blessings (HaMelech HaKadosh / HaMishpat).
            const swapped = f.aseretYemeiTeshuva && /האל הקדוש|מלך אהב צדקה/.test(text);
            if (!swapped)
              expect([section.ref, i + 1, r.segmentFilter!(i + 1, h)]).toEqual([section.ref, i + 1, true]);
          }
        });
      }
    }
  });
});

describe('Edot Amidah rules on real Sefaria segments', () => {
  it('hides the fast-day, winter, Rosh Chodesh, Al HaNissim and Avinu Malkeinu inserts on an ordinary summer day', () => {
    const AMIDA: Partial<Record<ServiceId, string>> = {
      shacharit: 'Weekday Shacharit, Amida',
      mincha: 'Weekday Mincha, Amida',
      maariv: 'Weekday Arvit, Amidah',
    };
    const all = (service: ServiceId) => hidden('edot', service, summer)[AMIDA[service]!];
    const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    expect(all('shacharit')).toEqual([
      15,
      16,
      17,
      21,
      22,
      30,
      31,
      34,
      35,
      36,
      37,
      38,
      47,
      48,
      49,
      73,
      ...range(74, 106),
    ]);
    // Mincha 51-63: Birkat Kohanim, said only at a late Mincha on a public fast.
    expect(all('mincha')).toEqual([14, 15, 16, 20, 21, 27, 28, 32, 33, 36, 37, 38, 39, 40, 47, 48, 49, ...range(51, 63), ...range(73, 107)]);
    expect(all('maariv')).toEqual([18, 19, 27, 28, 31, 32, 33, 34, 35, 41, 42, 43, ...range(53, 61)]);
  });

  it('keeps Birkat Kohanim (Mincha: on a fast) and private-fast notes, and gates seasonal passages', () => {
    const summerHidden = (s: ServiceId) => hidden('edot', s, summer);
    // Shacharit/Mincha 60: "אלהינו ואלהי אבותינו, ברכנו בברכה המשלשת". Shacharit 101/104 and Mincha
    // 100/103: "אבינו מלכנו חננו ועננו". Arvit 60: the Kedushah. Mincha 69-70: notes on a private fast.
    const shacharit = Object.values(summerHidden('shacharit')).flat();
    const mincha = Object.values(summerHidden('mincha')).flat();
    const maariv = Object.values(summerHidden('maariv')).flat();
    expect(shacharit).not.toContain(60);
    for (const n of [69, 70]) expect(mincha).not.toContain(n);
    expect(mincha).toContain(60);
    const fastMincha = hidden('edot', 'mincha', { ...summer, aneinu: true, fastDay: 'tevet' })['Weekday Mincha, Amida'];
    for (const n of [51, 52, 60, 63]) expect(fastMincha).not.toContain(n);
    expect(maariv).toContain(60);
    const tenDays = hidden('edot', 'mincha', { ...summer, aseretYemeiTeshuva: true, avinuMalkeinu: true });
    for (const n of [100, 103]) expect(tenDays['Weekday Mincha, Amida']).not.toContain(n);
    const saturdayNight = hidden('edot', 'maariv', { ...summer, motzaeiShabbat: true });
    expect(saturdayNight['Weekday Arvit, Amidah']).not.toContain(60);
  });

  it("shows Ya'aleh V'Yavo only when it applies (stored as raw HTML, so headings are seen)", () => {
    const rc = { ...summer, yaalehVeyavo: true };
    const ordinary = hidden('edot', 'shacharit', summer)['Weekday Shacharit, Amida'] ?? [];
    const onRc = hidden('edot', 'shacharit', rc)['Weekday Shacharit, Amida'] ?? [];
    for (const n of [34, 35, 36, 37, 38]) {
      expect(ordinary).toContain(n);
      expect(onRc).not.toContain(n);
    }
  });

  it('shows the "Hallel here" note (Shacharit 73) whenever Hallel is said, whatever Ya\'aleh V\'Yavo does', () => {
    const shown = (f: SiddurFlags) => !(hidden('edot', 'shacharit', f)['Weekday Shacharit, Amida'] ?? []).includes(73);
    expect(SAMPLES['Siddur Edot HaMizrach, Weekday Shacharit, Amida'][72]).toContain('הלל');
    expect(shown(summer)).toBe(false);
    expect(shown({ ...summer, yaalehVeyavo: true, roshChodesh: true, hallel: 'partial' })).toBe(true);
    expect(shown({ ...summer, alHanissim: 'chanukah', hallel: 'full' })).toBe(true);
    // Ya'aleh V'Yavo without Hallel (not a real day) no longer drags the note in with it.
    expect(shown({ ...summer, yaalehVeyavo: true })).toBe(false);
  });

  it("Mincha: Aneinu on fast days, Nachem and its ending only on Tisha B'Av, the late-Mincha note on fasts", () => {
    const mincha = (f: SiddurFlags) => hidden('edot', 'mincha', f)['Weekday Mincha, Amida'] ?? [];
    const he = SAMPLES['Siddur Edot HaMizrach, Weekday Mincha, Amida'];
    expect(normaliseHe(he[26])).toContain('נחם');
    expect(normaliseHe(he[27])).toContain('מנחם ציון');
    expect(normaliseHe(he[28])).toContain('בונה ירושלים');
    expect(normaliseHe(he[51])).toContain('מנחה קטנה');
    const fast = { ...summer, aneinu: true, fastDay: 'tammuz' as const };
    const av = { ...fast, fastDay: 'av' as const };
    expect(mincha(summer)).toContain(52);
    for (const f of [fast, av]) expect(mincha(f)).not.toContain(52);
    expect(mincha(summer)).toEqual(expect.arrayContaining([14, 15, 16, 27, 28, 32, 33]));
    expect(mincha(summer)).not.toContain(29);
    expect(mincha(fast)).toEqual(expect.arrayContaining([27, 28]));
    for (const n of [14, 15, 16, 29, 32, 33]) expect(mincha(fast)).not.toContain(n);
    expect(mincha(av)).toContain(29);
    for (const n of [14, 15, 16, 27, 28, 32, 33]) expect(mincha(av)).not.toContain(n);
    const r = resolveService('edot', 'mincha', av, 2).find((x) => x.section.id === 'amidah')!;
    expect(r.isInsert!(52, he[51])).toBe(true);
    expect(r.isInsert!(27, he[26])).toBe(true);
  });

  it("Arvit: the \"some say\" Aneinu (27-28) only on Tisha B'Av night", () => {
    const maariv = (f: SiddurFlags) => hidden('edot', 'maariv', f)['Weekday Arvit, Amidah'] ?? [];
    expect(normaliseHe(SAMPLES['Siddur Edot HaMizrach, Weekday Arvit, Amidah'][26])).toContain('בתשעה באב יש אומרים');
    expect(maariv(summer)).toEqual(expect.arrayContaining([27, 28]));
    expect(maariv({ ...summer, fastDay: 'tammuz' })).toEqual(expect.arrayContaining([27, 28]));
    expect(maariv({ ...summer, fastDay: 'av' })).not.toEqual(expect.arrayContaining([27]));
    expect(maariv({ ...summer, fastDay: 'av' })).not.toEqual(expect.arrayContaining([28]));
  });

  it('shows the summer or winter blessing, not both', () => {
    const inSummer = hidden('edot', 'shacharit', summer)['Weekday Shacharit, Amida'];
    const inWinter = hidden('edot', 'shacharit', winter)['Weekday Shacharit, Amida'];
    expect(inSummer).toEqual(expect.arrayContaining([21, 22]));
    expect(inSummer).not.toEqual(expect.arrayContaining([19, 20]));
    expect(inWinter).toEqual(expect.arrayContaining([19, 20]));
    expect(inWinter).not.toEqual(expect.arrayContaining([21, 22]));
  });
});

describe('Song of the Day shows only today\'s psalm', () => {
  /** Kept segment numbers of a section on `weekday`. */
  function kept(nusach: Nusach, ref: string, id: string, f: SiddurFlags, weekday: number): number[] {
    const r = resolveService(nusach, 'shacharit', f, weekday).find((x) => x.section.id === id)!;
    return SAMPLES[ref].map((h, i) => (r.segmentFilter!(i + 1, h) ? i + 1 : 0)).filter(Boolean);
  }
  const ASH = 'Siddur Ashkenaz, Weekday, Shacharit, Concluding Prayers, Song of the Day';
  const EDOT = 'Siddur Edot HaMizrach, Weekday Shacharit, Song of the Day';
  const EDOT_RC = 'Siddur Edot HaMizrach, Rosh Hodesh, Song of the Day';

  it('Ashkenaz: Monday and Thursday', () => {
    expect(kept('ashkenaz', ASH, 'songOfTheDay', summer, 1)).toEqual([1, 5, 6, 7]);
    expect(kept('ashkenaz', ASH, 'songOfTheDay', summer, 4)).toEqual([1, 14, 15, 16]);
  });

  it('Edot: Monday and Thursday, with the special-day psalms only on their own day', () => {
    const tail = [27, 28, 29, 30]; // closing verse and Kaddish
    expect(kept('edot', EDOT, 'songOfTheDay', summer, 1)).toEqual([1, 2, 5, 6, ...tail]);
    expect(kept('edot', EDOT, 'songOfTheDay', summer, 4)).toEqual([1, 2, 11, 12, ...tail]);
    const chanukah = { ...summer, alHanissim: 'chanukah' as const };
    expect(kept('edot', EDOT, 'songOfTheDay', chanukah, 4)).toEqual([1, 2, 11, 12, 19, 20, ...tail]);
    // Each fast shows only its own psalm, even though Aneinu is said on all of them.
    const fast = (fastDay: SiddurFlags['fastDay']) => ({ ...summer, aneinu: true, fastDay });
    expect(kept('edot', EDOT, 'songOfTheDay', fast('tevet'), 0)).toEqual([1, 2, 3, 4, 15, 16, ...tail]);
    expect(kept('edot', EDOT, 'songOfTheDay', fast('esther'), 1)).toEqual([1, 2, 5, 6, 21, 22, ...tail]);
    expect(kept('edot', EDOT, 'songOfTheDay', fast('tammuz'), 4)).toEqual([1, 2, 11, 12, 23, 24, ...tail]);
    expect(kept('edot', EDOT, 'songOfTheDay', fast('av'), 4)).toEqual([1, 2, 11, 12, ...tail]);
  });

  it('Edot Rosh Chodesh node: Monday and Friday', () => {
    const rc = { ...summer, roshChodesh: true, yaalehVeyavo: true, tachanun: false };
    expect(kept('edot', EDOT_RC, 'songOfTheDayRoshChodesh', rc, 1)).toEqual([1, 4, 5, 15, 16, 17, 18, 19]);
    expect(kept('edot', EDOT_RC, 'songOfTheDayRoshChodesh', rc, 5)).toEqual([1, 12, 13, 15, 16, 17, 18, 19]);
  });
});

describe('Havdalah at home after Maariv', () => {
  const ids = (nusach: Nusach, f: SiddurFlags) =>
    resolveService(nusach, 'maariv', f, 6)
      .filter((r) => r.include)
      .map((r) => r.section.id);

  /** Segments of the Maariv Havdalah hidden on a night, from the real Sefaria text. */
  const hiddenHavdalah = (nusach: Nusach, f: SiddurFlags) => {
    const r = resolveService(nusach, 'maariv', f, 0).find((x) => x.section.id === 'havdalah')!;
    const he = SAMPLES[r.section.ref];
    return he.map((h, i) => (r.segmentFilter!(i + 1, h) ? 0 : i + 1)).filter(Boolean);
  };
  const afterYomTov = { ...summer, motzaeiYomTov: 'yomTov' as const };
  const afterYomKippur = { ...summer, motzaeiYomTov: 'yomKippur' as const };

  it.each(['ashkenaz', 'edot'] as Nusach[])('%s: ends Maariv after Yom Tov and Yom Kippur too', (nusach) => {
    expect(ids(nusach, afterYomTov).at(-1)).toBe('havdalah');
    expect(ids(nusach, afterYomKippur).at(-1)).toBe('havdalah');
    // Not on a Saturday night that begins Yom Tov.
    expect(ids(nusach, { ...summer, motzaeiShabbat: true, isRestDay: true })).not.toContain('havdalah');
  });

  it('after Shabbat all of it; after Yom Tov wine alone; after Yom Kippur wine and a flame', () => {
    const he = (nusach: Nusach, n: number) =>
      normaliseHe(SAMPLES[siddurContent(nusach).services.havdalah[0].ref][n - 1]);
    // Ashkenaz (Daat): 13 spices, 15 flame.
    expect(he('ashkenaz', 13)).toContain('בשמים');
    expect(he('ashkenaz', 15)).toContain('מאורי האש');
    expect(hiddenHavdalah('ashkenaz', { ...summer, motzaeiShabbat: true })).toEqual([]);
    expect(hiddenHavdalah('ashkenaz', afterYomTov)).toEqual([13, 15]);
    expect(hiddenHavdalah('ashkenaz', afterYomKippur)).toEqual([13]);
    // Edot: 12 spices, 13-14 the flame (its instruction and blessing).
    expect(he('edot', 12)).toContain('בשמים');
    expect(he('edot', 14)).toContain('מאורי האש');
    expect(hiddenHavdalah('edot', { ...summer, motzaeiShabbat: true })).toEqual([]);
    expect(hiddenHavdalah('edot', afterYomTov)).toEqual([12, 13, 14]);
    expect(hiddenHavdalah('edot', afterYomKippur)).toEqual([12]);
    // Part of the text on those nights, not "added today".
    const r = resolveService('ashkenaz', 'maariv', { ...summer, motzaeiShabbat: true }, 6).find((x) => x.section.id === 'havdalah')!;
    expect(r.isInsert!(13, '')).toBe(false);
  });

  it.each(['ashkenaz', 'edot'] as Nusach[])('%s: ends Maariv after Shabbat, not on weekdays or before Tisha B\'Av', (nusach) => {
    const saturdayNight = { ...summer, motzaeiShabbat: true };
    expect(ids(nusach, saturdayNight).at(-1)).toBe('havdalah');
    expect(ids(nusach, summer)).not.toContain('havdalah');
    // Tisha B'Av begins as Shabbat ends: the cup waits for the end of the fast.
    expect(ids(nusach, { ...saturdayNight, fastDay: 'av' })).not.toContain('havdalah');
    // The same text as the Havdalah page.
    const page = siddurContent(nusach).services.havdalah[0];
    const inMaariv = siddurContent(nusach).services.maariv.find((x) => x.id === 'havdalah')!;
    expect(inMaariv.ref).toBe(page.ref);
    expect(inMaariv.titleEn).toBe('Havdalah at home, after Maariv');
  });
});
