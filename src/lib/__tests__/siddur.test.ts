import { foundationsPath, pathLessons } from '../kavanah';
import {
  allRefs,
  allRequests,
  evalCondition,
  Nusach,
  resolveService,
  ResolvedSection,
  SERVICE_IDS,
  ServiceId,
  siddurContent,
  SiddurSectionId,
} from '../siddur';
import type { SiddurFlags } from '../siddurFlags';

const NUSACHIM: Nusach[] = ['ashkenaz', 'edot'];
const SUN = 0;
const MON = 1;
const TUE = 2;
const THU = 4;

/** An ordinary summer weekday. */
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
const flags = (over: Partial<SiddurFlags> = {}): SiddurFlags => ({
  ...plain,
  ...over,
});

function find(
  n: Nusach,
  service: ServiceId,
  id: SiddurSectionId,
  f: SiddurFlags = plain,
  weekday = TUE,
): ResolvedSection {
  const r = resolveService(n, service, f, weekday).find((x) => x.section.id === id);
  if (!r) throw new Error(`${n} ${service}: no section ${id}`);
  return r;
}

describe('siddur structure', () => {
  it.each(NUSACHIM)('%s: every service resolves with included sections', (n) => {
    for (const service of SERVICE_IDS) {
      const res = resolveService(n, service, plain, TUE);
      expect(res.length).toBeGreaterThan(0);
      expect(res.some((r) => r.include)).toBe(true);
    }
  });

  it.each(NUSACHIM)('%s: section ids are unique within each service', (n) => {
    for (const service of SERVICE_IDS) {
      const ids = siddurContent(n).services[service].map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it.each(NUSACHIM)('%s: every service has an amidah where expected', (n) => {
    for (const service of ['shacharit', 'mincha', 'maariv'] as const) {
      expect(find(n, service, 'amidah').include).toBe(true);
    }
  });

  it('kavanah lessons link to sections that exist in both nusachim', () => {
    const ids = new Set(
      NUSACHIM.flatMap((n) =>
        Object.values(siddurContent(n).services)
          .flat()
          .map((s) => s.id),
      ),
    );
    for (const l of pathLessons(foundationsPath)) {
      if (l.relatedPrayer) expect(ids.has(l.relatedPrayer)).toBe(true);
    }
  });

  it('uses the exact versions and ref spellings from the research', () => {
    expect(siddurContent('edot').versions.he).toBe(' Shaliehsaboo Edition');
    expect(siddurContent('ashkenaz').versions.he).toBe('The Metsudah siddur, 1981');
    const ash = allRefs('ashkenaz');
    expect(ash).toContain('Siddur Ashkenaz, Weekday, Minchah, Amida, Keduasha');
    expect(ash).toContain('Siddur Ashkenaz, Weekday, Maariv, Amidah, Patriarchs');
    const edot = allRefs('edot');
    expect(edot).toContain('Siddur Edot HaMizrach, Weekday Shacharit, Amida');
    expect(edot).toContain('Siddur Edot HaMizrach, Weekday Arvit, Amidah');
  });

  it('marks sections without free English as Hebrew only', () => {
    expect(find('ashkenaz', 'shacharit', 'hallel').section.hebrewOnly).toBe(true);
    expect(find('ashkenaz', 'meeinShalosh', 'meeinShalosh').section.hebrewOnly).toBe(true);
    expect(find('edot', 'shacharit', 'torahReading').section.hebrewOnly).toBe(true);
    expect(find('edot', 'shacharit', 'shema').section.hebrewOnly).toBeUndefined();
  });
});

describe('conditions', () => {
  it.each(NUSACHIM)('%s: Tachanun follows flags.tachanun', (n) => {
    const id = n === 'ashkenaz' ? 'nefilatApayim' : 'vidui';
    expect(find(n, 'shacharit', id).include).toBe(true);
    expect(find(n, 'shacharit', id, flags({ tachanun: false })).include).toBe(false);
    const minchaId = n === 'ashkenaz' ? 'tachanun' : 'vidui';
    const mincha = find(n, 'mincha', minchaId, flags({ tachanun: false }));
    if (n === 'ashkenaz') expect(mincha.include).toBe(false);
    else {
      expect(mincha.include).toBe(true);
      expect(mincha.segmentFilter!(1, '')).toBe(false);
      expect(mincha.segmentFilter!(12, '')).toBe(true); // Full Kaddish remains.
    }
  });

  it('Ashkenaz Monday/Thursday Tachanun additions only on Mon/Thu', () => {
    expect(find('ashkenaz', 'shacharit', 'tachanunMonThu', plain, MON).include).toBe(true);
    expect(find('ashkenaz', 'shacharit', 'tachanunMonThu', plain, TUE).include).toBe(false);
    expect(
      find('ashkenaz', 'shacharit', 'tachanunMonThu', flags({ tachanun: false }), MON).include,
    ).toBe(false);
  });

  it.each(NUSACHIM)('%s: Torah reading only Mon/Thu on an ordinary weekday', (n) => {
    const days = [0, 1, 2, 3, 4, 5].filter(
      (d) => find(n, 'shacharit', 'torahReading', plain, d).include,
    );
    expect(days).toEqual([MON, THU]);
    // Rosh Chodesh on a Sunday.
    expect(find(n, 'shacharit', 'torahReading', flags({ yaalehVeyavo: true }), SUN).include).toBe(
      true,
    );
  });

  it.each(NUSACHIM)('%s: Hallel only when flagged', (n) => {
    expect(find(n, 'shacharit', 'hallel').include).toBe(false);
    expect(find(n, 'shacharit', 'hallel', flags({ hallel: 'partial' })).include).toBe(true);
    expect(find(n, 'shacharit', 'hallel', flags({ hallel: 'full' })).include).toBe(true);
  });

  it.each(NUSACHIM)('%s: Omer counted in Maariv only during the Omer', (n) => {
    expect(find(n, 'maariv', 'sefiratHaomer').include).toBe(false);
    expect(find(n, 'maariv', 'sefiratHaomer', flags({ omerDay: 12 })).include).toBe(true);
  });

  it('evaluates any/nullable/weekday conditions', () => {
    expect(evalCondition({ alHanissim: true }, flags({ alHanissim: 'purim' }), TUE)).toBe(true);
    expect(evalCondition({ alHanissim: 'chanukah' }, flags({ alHanissim: 'purim' }), TUE)).toBe(
      false,
    );
    expect(evalCondition({ alHanissim: false }, plain, TUE)).toBe(true);
    expect(evalCondition({ rainPhrase: null }, flags({ rainPhrase: null }), TUE)).toBe(true);
    expect(evalCondition({ any: [{ weekdays: [MON] }, { aneinu: true }] }, plain, TUE)).toBe(false);
    expect(evalCondition({ any: [{ weekdays: [MON] }, { aneinu: true }] }, plain, MON)).toBe(true);
  });
});

describe('Ashkenaz inserts by segment number', () => {
  const keep = (id: SiddurSectionId, f: SiddurFlags, i: number, service: ServiceId = 'shacharit') =>
    find('ashkenaz', service, id, f).segmentFilter!(i, '');

  it("filters Ya'aleh V'Yavo (Temple Service 3) in and out", () => {
    expect(keep('amidahTempleService', plain, 3)).toBe(false);
    expect(keep('amidahTempleService', flags({ yaalehVeyavo: true }), 3)).toBe(true);
    expect(keep('amidahTempleService', plain, 1)).toBe(true);
    expect(keep('amidahTempleService', plain, 5)).toBe(true);
  });

  it('marks rule-matched segments as inserts, whether or not they are kept', () => {
    const r = find('ashkenaz', 'shacharit', 'amidahTempleService');
    expect(r.isInsert!(3, '')).toBe(true);
    expect(r.isInsert!(1, '')).toBe(false);
  });

  it('selects Morid HaTal vs Mashiv HaRuach, or neither', () => {
    // 2-3 are the summer heading and "morid hatal", 4-6 the winter heading, phrase and note.
    const shown = (f: SiddurFlags) => [2, 3, 4, 5, 6].map((i) => keep('amidahDivineMight', f, i));
    expect(shown(plain)).toEqual([true, true, false, false, false]);
    expect(shown(flags({ rainPhrase: 'mashivHaruach' }))).toEqual([false, false, true, true, true]);
    expect(shown(flags({ rainPhrase: null }))).toEqual(Array(5).fill(false));
    expect(keep('amidahDivineMight', plain, 1)).toBe(true);
  });

  it('selects Al HaNissim for Chanukah vs Purim', () => {
    const ch = flags({ alHanissim: 'chanukah' });
    expect([6, 7, 8].map((i) => keep('amidahThanksgiving', ch, i))).toEqual([true, true, false]);
    expect(keep('amidahThanksgiving', ch, 5)).toBe(true);
    const pu = flags({ alHanissim: 'purim' });
    expect([6, 7, 8].map((i) => keep('amidahThanksgiving', pu, i))).toEqual([true, false, true]);
    expect([6, 7, 8].map((i) => keep('amidahThanksgiving', plain, i))).toEqual([
      false,
      false,
      false,
    ]);
  });

  it('Aneinu at Mincha only on fast days', () => {
    expect(keep('amidahResponseToPrayer', plain, 3, 'mincha')).toBe(false);
    expect(keep('amidahResponseToPrayer', flags({ aneinu: true }), 3, 'mincha')).toBe(true);
    expect(find('ashkenaz', 'shacharit', 'amidahResponseToPrayer').segmentFilter).toBeUndefined();
  });
});

describe('Edot inserts by heading match', () => {
  // Fixture shaped like the Shaliehsaboo markup (research "Markup notes").
  const amidah = [
    '<b>אַתָּה</b> גִבּוֹר לְעוֹלָם אֲדֹנָי, <small>בקיץ:</small> מוֹרִיד הַטָּל: <small>בחורף:</small> מַשִּׁיב הָרוּחַ',
    '<small>בקיץ:</small>',
    '<b>בָּרְכֵנוּ</b> יְהֹוָה אֱלֹהֵינוּ בְּכָל מַעֲשֵׂה יָדֵינוּ',
    '<small>בחורף:</small>',
    '<b>בָּרֵךְ</b> עָלֵינוּ יְהֹוָה אֱלֹהֵינוּ אֶת הַשָּׁנָה הַזֹּאת',
    '<b>תְּקַע</b> בְּשׁוֹפָר גָּדוֹל לְחֵרוּתֵנוּ',
    '<small>בראש חודש ובחול המועד:</small>',
    '<b>אֱלֹהֵינוּ</b> וֵאלֹהֵי אֲבוֹתֵינוּ יַעֲלֶה וְיָבֹא',
    '<small><small>בחנוכה:</small></small> בִּימֵי מַתִּתְיָה',
    '<small>בפורים:</small> בִּימֵי מָרְדְּכַי וְאֶסְתֵּר',
  ];
  const kept = (service: ServiceId, f: SiddurFlags) => {
    const filter = find('edot', service, 'amidah', f).segmentFilter!;
    return amidah.filter((he, i) => filter(i + 1, he)).map((he) => amidah.indexOf(he));
  };

  it.each(['shacharit', 'mincha', 'maariv'] as const)(
    '%s: summer Barchenu vs winter Barech Aleinu',
    (service) => {
      expect(kept(service, plain)).toEqual([0, 1, 2, 5]);
      const winter = flags({
        rainRequest: 'tenTalUmatar',
        rainPhrase: 'mashivHaruach',
      });
      expect(kept(service, winter)).toEqual([0, 3, 4, 5]);
    },
  );

  it("Ya'aleh V'Yavo and Al HaNissim follow the flags", () => {
    expect(kept('shacharit', flags({ yaalehVeyavo: true }))).toEqual([0, 1, 2, 5, 6, 7]);
    expect(kept('shacharit', flags({ alHanissim: 'chanukah' }))).toEqual([0, 1, 2, 5, 8]);
    expect(kept('shacharit', flags({ alHanissim: 'purim' }))).toEqual([0, 1, 2, 5, 9]);
  });

  it('Avinu Malkeinu (Shacharit 74-106) only in the Ten Days', () => {
    const f = find('edot', 'shacharit', 'amidah').segmentFilter!;
    expect(f(80, 'אָבִינוּ מַלְכֵּנוּ')).toBe(false);
    const asy = find(
      'edot',
      'shacharit',
      'amidah',
      flags({ aseretYemeiTeshuva: true, avinuMalkeinu: true }),
    ).segmentFilter!;
    expect(asy(80, 'אָבִינוּ מַלְכֵּנוּ')).toBe(true);
  });
});

describe('allRefs', () => {
  it.each(NUSACHIM)('%s: unique, prefixed, no cemetery Asher Yatzar', (n) => {
    const refs = allRefs(n);
    expect(new Set(refs).size).toBe(refs.length);
    const prefix = n === 'ashkenaz' ? 'Siddur Ashkenaz, ' : 'Siddur Edot HaMizrach, ';
    for (const r of refs) expect(r.startsWith(prefix)).toBe(true);
    expect(refs.some((r) => r.includes('Etchem Badin'))).toBe(false);
  });

  it('drops segment refs covered by their node', () => {
    const edot = allRefs('edot');
    expect(edot).toContain('Siddur Edot HaMizrach, Preparatory Prayers, Morning Blessings');
    expect(edot).not.toContain('Siddur Edot HaMizrach, Preparatory Prayers, Morning Blessings 5');
    expect(allRefs('ashkenaz')).toContain(
      'Siddur Ashkenaz, Weekday, Shacharit, Preparatory Prayers, Asher Yatzar',
    );
  });
});

describe('allRequests', () => {
  it.each(NUSACHIM)('%s: one request per ref, nusach versions by default', (n) => {
    const reqs = allRequests(n);
    expect(reqs.map((r) => r.ref)).toEqual(allRefs(n));
    const amidah = reqs.find((r) => r.ref.includes('Amid'))!;
    expect(amidah.versions).toEqual({ ...siddurContent(n).versions, raw: true });
  });

  // Sections whose Sefaria English has fewer segments than the Hebrew (live validation, task 062):
  // each must have its checked alignment (enSegments) or be Hebrew only. The live suite checks counts.
  it.each([
    ['ashkenaz', 'brachotFood', 'brachot'],
    ['ashkenaz', 'tefilatHaderech', 'tefilatHaderech'],
    ['edot', 'shacharit', 'pesukeiDezimra'],
    ['edot', 'shacharit', 'amidah'],
    ['edot', 'shacharit', 'vidui'],
    ['edot', 'shacharit', 'ashrei'],
    ['edot', 'shacharit', 'aleinu'],
    ['edot', 'mincha', 'vidui'],
    ['edot', 'mincha', 'aleinu'],
    ['edot', 'maariv', 'amidah'],
    ['edot', 'maariv', 'aleinu'],
    ['edot', 'brachotFood', 'brachot'],
    ['edot', 'tefilatHaderech', 'tefilatHaderech'],
  ] as [Nusach, ServiceId, SiddurSectionId][])('%s %s/%s: English reconciled or Hebrew only', (n, service, id) => {
    const sec = siddurContent(n).services[service].find((x) => x.id === id)!;
    expect(sec.hebrewOnly === true || (sec.enSegments ?? 0) > 0).toBe(true);
  });

  it('applies the Ashkenaz Daat overrides (Hebrew only outside Metsudah)', () => {
    const reqs = allRequests('ashkenaz');
    const v = (suffix: string) => reqs.find((r) => r.ref.endsWith(suffix))!.versions;
    const metsudahEn = siddurContent('ashkenaz').versions.en;
    // Hallel: one pinned Hebrew source per leaf (Metsudah's psalms, Daat's opening blessing).
    expect(v('Rosh Chodesh, Hallel, Psalm 113')).toEqual({
      he: 'The Metsudah siddur: a new linear siddur with English translation by Avrohom Davis, 1981',
      en: metsudahEn,
      raw: true,
    });
    expect(v('Hallel, Berakhah before the Hallel')).toEqual({ he: 'Daat Siddur Ashkenaz', en: metsudahEn, raw: true });
    expect(v('Al Hamichyah')).toEqual({ he: 'Daat Siddur Ashkenaz', en: metsudahEn, raw: true });
    const cc0 = { he: 'Daat Siddur Ashkenaz', en: 'Sefaria Community Translation', raw: true };
    expect(v('Barachot Rishonot')).toEqual(cc0);
    expect(v('Tefillat HaDerech')).toEqual(cc0);
  });
});

describe('Shacharit order', () => {
  const ids = (n: Nusach, f: SiddurFlags = plain, weekday = TUE) =>
    resolveService(n, 'shacharit', f, weekday)
      .filter((r) => r.include)
      .map((r) => r.section.id);
  const rc = flags({ roshChodesh: true, yaalehVeyavo: true, hallel: 'partial', tachanun: false, lamenatzeach: false });

  it.each(NUSACHIM)('%s: starts with Modeh Ani and includes Tallit and Tefillin', (n) => {
    const all = siddurContent(n).services.shacharit.map((s) => s.id);
    expect(all[0]).toBe('modehAni');
    expect(all).toEqual(expect.arrayContaining(['tallit', 'tefillin']));
    expect(all.indexOf('tallit')).toBeLessThan(all.indexOf('tefillin'));
  });

  it('Ashkenaz follows the Sefaria index', () => {
    const all = siddurContent('ashkenaz').services.shacharit.map((s) => s.id);
    expect(all.slice(0, 16)).toEqual([
      'modehAni',
      'netilatYadayim',
      'asherYatzar',
      'elokaiNeshama',
      'tzitzit',
      'torahBlessings',
      'torahStudy',
      'tallit',
      'tefillin',
      'maTovu',
      'adonOlam',
      'yigdal',
      'morningBlessings',
      'akedah',
      'sovereigntyOfHeaven',
      'offerings',
    ]);
    expect(all.slice(all.indexOf('amidahThanksgiving'), all.indexOf('amidahPeace') + 1)).toEqual([
      'amidahThanksgiving',
      'amidahBirkatKohanim',
      'amidahPeace',
    ]);
    expect(all.slice(all.indexOf('ashrei'))).toEqual([
      'ashrei',
      'lamenatzeach',
      'uvaLetzion',
      'musafRoshChodesh',
      'kaddishShalem',
      'aleinu',
      'mournersKaddish',
      'songOfTheDay',
      'barchiNafshi',
      'ledavid',
      'sixRemembrances',
      'thirteenPrinciples',
    ]);
  });

  it('Edot follows the Sefaria index', () => {
    const today = ids('edot');
    expect(today.slice(0, 10)).toEqual([
      'modehAni',
      'morningBlessings',
      'torahBlessings',
      'petichatEliyahu',
      'tallit',
      'tefillin',
      'hannahsPrayer',
      'morningPrayer',
      'ketoret',
      'hodu',
    ]);
    expect(today.slice(today.indexOf('ashrei'))).toEqual([
      'ashrei',
      'uvaLetzion',
      'beitYaakov',
      'songOfTheDay',
      'kaveh',
      'aleinu',
    ]);
  });

  it('Edot uses the Rosh Hodesh node on Rosh Chodesh, in its order', () => {
    const today = ids('edot', rc);
    expect(today.slice(today.indexOf('ashrei'))).toEqual([
      'ashrei',
      'uvaLetzionRoshChodesh',
      'beitYaakov',
      'songOfTheDayRoshChodesh',
      'musafRoshChodesh',
      'barchiNafshi',
      'kavehRoshChodesh',
      'ketoretRoshChodesh',
      'aleinuRoshChodesh',
    ]);
  });

  it.each(NUSACHIM)('%s: Rosh Chodesh Musaf and Barchi Nafshi only on Rosh Chodesh', (n) => {
    for (const id of ['musafRoshChodesh', 'barchiNafshi'] as const) {
      expect(find(n, 'shacharit', id).include).toBe(false);
      expect(find(n, 'shacharit', id, rc).include).toBe(true);
    }
  });

  it('Ashkenaz: Lamenatze\'ach on its own days, LeDavid in its season, the rest always', () => {
    expect(find('ashkenaz', 'shacharit', 'lamenatzeach').include).toBe(true);
    expect(find('ashkenaz', 'shacharit', 'lamenatzeach', rc).include).toBe(false);
    // Not Tachanun's days: said on Lag BaOmer, for example (MB 131:35).
    expect(find('ashkenaz', 'shacharit', 'lamenatzeach', flags({ tachanun: false })).include).toBe(true);
    expect(find('ashkenaz', 'shacharit', 'ledavid').include).toBe(false);
    expect(find('ashkenaz', 'shacharit', 'ledavid', flags({ ledavid: true })).include).toBe(true);
    expect(ids('ashkenaz').slice(-6)).toEqual([
      'kaddishShalem',
      'aleinu',
      'mournersKaddish',
      'songOfTheDay',
      'sixRemembrances',
      'thirteenPrinciples',
    ]);
    expect(find('ashkenaz', 'shacharit', 'musafRoshChodesh').section.refs?.[0]).toBe(
      'Siddur Ashkenaz, Kaddish, Half Kaddish',
    );
  });
});

