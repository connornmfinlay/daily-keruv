import fixture from './fixtures/siddur-action-marks.json';
import type { Nusach, ServiceId, SiddurSectionId } from '../siddur';
import { ACTION_MARKS, prayerWords, splitActionMarks, withActionMarks, withoutActionMarks } from '../siddurActions';
import type { ReaderRow, SiddurRow } from '../siddurReader';
import { parseSegment, stripNikud } from '../siddurText';

// Real segments (raw Sefaria HTML, 1-based index) of the stored siddur text, checked 2026-09-30:
// only the segments that hold an anchor, plus look-alikes (instructions, Kaddish, Kedushah deSidra).
type Fixture = Record<Nusach, Partial<Record<ServiceId, Partial<Record<SiddurSectionId, [number, string][]>>>>>;
const FIXTURE = fixture as unknown as Fixture;

function rowsFor(nusach: Nusach, service: ServiceId, nikud = true) {
  return Object.entries(FIXTURE[nusach][service] ?? {}).map(([id, segs]) => ({
    id: id as SiddurSectionId,
    rows: segs.map(([n, html]): SiddurRow => {
      const he = parseSegment(html, 'he');
      return {
        key: `${id}-${n}`,
        index: n,
        he: nikud ? he : { ...he, runs: he.runs.map((r) => ({ ...r, text: stripNikud(r.text) })) },
        en: null,
        insert: false,
      };
    }),
  }));
}

/** `id@row: next word` for every triangle, in row order. */
function placed(nusach: Nusach, service: ServiceId, nikud = true, sukkot = false, tachanunDay = false): string[] {
  const out: string[] = [];
  for (const rows of withActionMarks(rowsFor(nusach, service, nikud), nusach, service, undefined, { sukkot, tachanunDay })) {
    for (const row of rows as SiddurRow[]) {
      if (!row.actions || !row.he) continue;
      const pieces = splitActionMarks(row.he.runs.map((r) => r.text).join(''));
      pieces.forEach((p, i) => {
        if (typeof p !== 'number') return;
        const next = pieces.slice(i + 1).find((x) => typeof x === 'string') as string;
        const word = stripNikud(withoutActionMarks(next)).trim().split(/[\s,:־]+/)[0];
        out.push(`${row.actions![p].id}@${row.key}: ${word}`);
      });
    }
  }
  return out;
}

const AVOT_A = (n: number, m: number) => [
  `avot-baruch@amidah-${n}: ברוך`,
  `avot-atah@amidah-${n}: אתה`,
  `avot-name@amidah-${n}: יהוה`,
  `magenAvraham-baruch@amidah-${m}: ברוך`,
  `magenAvraham-atah@amidah-${m}: אתה`,
  `magenAvraham-name@amidah-${m}: יהוה`,
];
const KEDUSHAH_A = [
  'kedushah-feet@amidahKedushah-2: נקדש',
  'kedushah-kadosh@amidahKedushah-4: קדוש',
  'kedushah-baruch@amidahKedushah-8: ברוך',
  'kedushah-yimloch@amidahKedushah-12: ימלך',
];
const MODIM_A = (closing: number, derabbanan: boolean) => [
  'modim-bow@amidahThanksgiving-2: מודים',
  'modim-name@amidahThanksgiving-2: יהוה',
  ...(derabbanan ? ['modim-bow@amidahThanksgiving-4: מודים'] : []),
  `hatovShimcha-baruch@amidahThanksgiving-${closing}: ברוך`,
  `hatovShimcha-atah@amidahThanksgiving-${closing}: אתה`,
  `hatovShimcha-name@amidahThanksgiving-${closing}: יהוה`,
];
const OSEH = (key: string) => [
  `osehShalom-left@${key}: עשה`,
  `osehShalom-right@${key}: הוא`,
  `osehShalom-forward@${key}: ועל`,
];
const AVOT_E = [
  'avot-baruch@amidah-3: ברוך',
  'avot-atah@amidah-3: אתה',
  'avot-name@amidah-3: יהוה',
  'magenAvraham-baruch@amidah-3: ברוך',
  'magenAvraham-atah@amidah-3: אתה',
  'magenAvraham-name@amidah-3: יהוה',
];
const KEDUSHAH_E = (n: number) => [
  `kedushah-feet@amidah-${n}: נקדישך`,
  `kedushah-kadosh@amidah-${n}: קדוש`,
  `kedushah-baruch@amidah-${n}: ברוך`,
  `kedushah-yimloch@amidah-${n}: ימלך`,
];
const MODIM_E = (modim: number, closing: number, derabbanan?: number) => [
  `modim-bow@amidah-${modim}: מודים`,
  `modim-name@amidah-${modim}: יהוה`,
  ...(derabbanan ? [`modim-bow@amidah-${derabbanan}: מודים`] : []),
  `hatovShimcha-baruch@amidah-${closing}: ברוך`,
  `hatovShimcha-atah@amidah-${closing}: אתה`,
  `hatovShimcha-name@amidah-${closing}: יהוה`,
];

/** The Amidah marks of task 082 (weekday Amidot and Modeh Ani; not the Musaf). */
const AMIDAH_IDS = /^(modehAni|avot|magenAvraham|hatovShimcha|modim|kedushah|osehShalom)[-@]/;
const amidah = (list: string[]) =>
  list.filter((p) => AMIDAH_IDS.test(p) && !p.includes('@musafRoshChodesh-'));
/** The Amidah marks placed in `section`. */
const amidahIn = (list: string[], section: string) =>
  list.filter((p) => AMIDAH_IDS.test(p) && p.includes(`@${section}-`));
/** Placements whose mark id matches `ids`. */
const only = (list: string[], ids: RegExp) => list.filter((p) => ids.test(p.split('@')[0]));

describe('withActionMarks on the stored text', () => {
  it('marks the Ashkenaz Amidot, Kedushah and Modeh Ani at the right words', () => {
    expect(amidah(placed('ashkenaz', 'shacharit'))).toEqual([
      'modehAni@modehAni-1: מודה',
      ...AVOT_A(3, 6),
      ...KEDUSHAH_A,
      ...MODIM_A(12, true),
      ...OSEH('amidahConcluding-3'),
    ]);
    expect(amidah(placed('ashkenaz', 'mincha'))).toEqual([
      ...AVOT_A(4, 7),
      ...KEDUSHAH_A,
      ...MODIM_A(12, true),
      ...OSEH('amidahConcluding-3'),
    ]);
    expect(amidah(placed('ashkenaz', 'maariv'))).toEqual([
      ...AVOT_A(3, 6),
      ...MODIM_A(10, false),
      ...OSEH('amidahConcluding-3'),
    ]);
  });

  it('marks the Edot HaMizrach Amidot, Kedushah and Modeh Ani at the right words', () => {
    expect(amidah(placed('edot', 'shacharit'))).toEqual([
      'modehAni@modehAni-4: מודה',
      ...AVOT_E,
      ...KEDUSHAH_E(9),
      // Modim deRabbanan (45) is printed as a collapsible note here: its title row (43) gets the triangle.
      ...MODIM_E(42, 50),
      ...OSEH('amidah-71'),
    ]);
    // Modim deRabbanan (45) is in small print, so modim-bow skips it; modimDerabbanan marks its title.
    expect(amidah(placed('edot', 'mincha'))).toEqual([
      ...AVOT_E,
      ...KEDUSHAH_E(8),
      ...MODIM_E(44, 50),
      ...OSEH('amidah-71'),
    ]);
    // No Kedushah in Maariv: Kedushah deSidra (60) stays unmarked; Kaddish's עושה שלום (66, 70) gets
    // only the Kaddish mark (checked below).
    expect(amidah(placed('edot', 'maariv'))).toEqual([...AVOT_E, ...MODIM_E(39, 44), ...OSEH('amidah-50')]);
  });

  it('finds the same words without nikud', () => {
    for (const n of ['ashkenaz', 'edot'] as Nusach[]) {
      for (const s of ['shacharit', 'mincha', 'maariv'] as ServiceId[]) {
        expect(placed(n, s, false)).toEqual(placed(n, s));
      }
    }
  });

  it('leaves instructions, other services and link rows alone', () => {
    const sections = rowsFor('ashkenaz', 'shacharit');
    const link: ReaderRow = { key: 'refuah', refuahLink: 'add' };
    const out = withActionMarks([...sections, { id: 'amidahHealing', rows: [link] }], 'ashkenaz', 'shacharit');
    const thanks = out[sections.findIndex((s) => s.id === 'amidahThanksgiving')] as SiddurRow[];
    // "כשאומר מודים כורע…" is the source's own instruction.
    expect(thanks[0].actions).toBeUndefined();
    expect(out[out.length - 1]).toEqual([link]);
    const other = withActionMarks(sections, 'ashkenaz', 'birkatHamazon');
    expect(other.flat().some((r) => 'actions' in r)).toBe(false);
  });

  it('keeps the action text and source with each triangle', () => {
    const [rows] = withActionMarks(rowsFor('ashkenaz', 'shacharit').slice(0, 1), 'ashkenaz', 'shacharit');
    const row = rows[0] as SiddurRow;
    expect(row.actions).toEqual([
      expect.objectContaining({ id: 'modehAni', source: expect.stringContaining('Kitzur Shulchan Aruch 1:2') }),
    ]);
    expect(row.actions![0].action.en).toMatch(/wake/);
  });
});

describe('action marks in every service (task 083)', () => {
  const PREP = /^(netilatYadayim|tallit|tefillin|hashemMelech|baruchSheamar|vayevarechDavid|tzedakah|poteach|yishtabach|barchu|yotzerTefillin|kedushatYotzer|tzitzit|shema|baruchShemQuiet|tehillotStand)/;

  it('marks the morning blessings, tallit, tefillin, Pesukei deZimra and the Shema (Ashkenaz)', () => {
    expect(only(placed('ashkenaz', 'shacharit'), PREP)).toEqual([
      'netilatYadayim@netilatYadayim-1: ברוך',
      'tallit@tallit-4: ברוך',
      'tefillinHand@tefillin-3: ברוך',
      'tefillinHead@tefillin-5: ברוך',
      'tefillinBaruchShem@tefillin-7: ברוך',
      'baruchSheamar@pesukeiDezimra-11: ברוך',
      'poteach@pesukeiDezimra-21: פותח',
      'vayevarechDavid@pesukeiDezimra-31: ויברך',
      'tzedakah@pesukeiDezimra-31: ואתה',
      'vayevarechDavid-sit@pesukeiDezimra-32: אשר',
      'yishtabach@pesukeiDezimra-37: ישתבח',
      'barchu-bow@shema-3: ברכו',
      'barchu-name@shema-3: יהוה',
      'tzitzitGather@shema-15: והביאנו',
      'shemaEyes@shema-18: שמע',
      'baruchShemQuiet@shema-20: ברוך',
      'shemaHandTefillin@shema-21: וקשרתם',
      'shemaHeadTefillin@shema-21: והיו',
      'shemaHandTefillin@shema-22: וקשרתם',
      'shemaHeadTefillin@shema-22: והיו',
      'tzitzitWordKiss@shema-23: ציצת',
      'tzitzitWordKiss@shema-23: ציצת',
      'tzitzitWordKiss@shema-23: לציצת',
      'tzitzitLook@shema-23: וראיתם',
      'tzitzitKiss@shema-29: לעד',
      'poteach@ashrei-1: פותח',
    ]);
    // No tallit or tefillin at night: only the Shema's own actions.
    expect(only(placed('ashkenaz', 'maariv'), PREP)).toEqual([
      'barchu-bow@barchu-2: ברכו',
      'barchu-name@barchu-2: יהוה',
      'shemaEyes@shema-5: שמע',
      'baruchShemQuiet@shema-7: ברוך',
    ]);
    expect(only(placed('ashkenaz', 'mincha'), PREP)).toEqual(['poteach@ashrei-1: פותח']);
  });

  it('marks the morning blessings, tallit, tefillin, Pesukei deZimra and the Shema (Edot HaMizrach)', () => {
    expect(only(placed('edot', 'shacharit'), PREP)).toEqual([
      'netilatYadayim@morningBlessings-3: ברוך',
      'tallit@tallit-3: ברוך',
      // One blessing for both tefillin: the conditional second blessing in the same row gets none.
      'tefillinHand@tefillin-3: ברוך',
      'tefillinFinger@tefillin-4: וארשתיך',
      'hashemMelech@hodu-10: יהוה',
      'baruchSheamar@pesukeiDezimra-2: ברוך',
      'poteach@pesukeiDezimra-7: פותח',
      'vayevarechDavid@pesukeiDezimra-15: ויברך',
      'tzedakah@pesukeiDezimra-15: ואתה',
      'vayevarechDavid-sit@pesukeiDezimra-15: אשר',
      'yotzerTefillin@shema-2: יוצר',
      'kedushatYotzer@shema-5: קדוש',
      'tzitzitShoulders@shema-9: מהר',
      'tzitzitGather@shema-9: מארבע',
      'shemaEyes@shema-11: שמע',
      'baruchShemQuiet@shema-12: ברוך',
      'shemaHandTefillin@shema-13: וקשרתם',
      'shemaHeadTefillin@shema-13: והיו',
      'shemaHandTefillin@shema-14: וקשרתם',
      'shemaHeadTefillin@shema-14: והיו',
      'tzitzitLook@shema-15: וראיתם',
      'tzitzitEyes@shema-15: ואחרי',
      'tzitzitKiss@shema-18: לעד',
      'tehillotStand@shema-21: תהילות',
      'poteach@ashrei-4: פותח',
    ]);
    expect(only(placed('edot', 'maariv'), PREP)).toEqual(['shemaEyes@shema-5: שמע', 'baruchShemQuiet@shema-6: ברוך']);
    expect(only(placed('edot', 'mincha'), PREP)).toEqual(['poteach@offerings-13: פותח']);
  });

  it('marks the start of each Amidah, Modim deRabbanan (Edot), Tachanun and Aleinu', () => {
    const REST = /^(amidahStart|modimDerabbanan|nefilatApayim|vaanachnuLoNeda|aleinu)$/;
    expect(only(placed('ashkenaz', 'shacharit'), REST)).toEqual([
      'amidahStart@amidah-2: אדני',
      'nefilatApayim@nefilatApayim-2: רחום',
      'vaanachnuLoNeda@shomerYisrael-5: מה',
      'amidahStart@musafRoshChodesh-3: אדני',
      'aleinu@aleinu-1: ואנחנו',
    ]);
    expect(only(placed('ashkenaz', 'mincha'), REST)).toEqual([
      'amidahStart@amidah-3: אדני',
      'nefilatApayim@tachanun-2: רחום',
      'vaanachnuLoNeda@tachanun-7: מה',
      'aleinu@aleinu-1: ואנחנו',
    ]);
    expect(only(placed('ashkenaz', 'maariv'), REST)).toEqual(['amidahStart@amidah-2: אדני', 'aleinu@aleinu-1: ואנחנו']);
    expect(only(placed('edot', 'shacharit'), REST)).toEqual([
      'amidahStart@amidah-2: אדני',
      'modimDerabbanan@amidah-43: מודים',
      'amidahStart@musafRoshChodesh-3: אדני',
      'modimDerabbanan@musafRoshChodesh-17: מודים',
      'aleinu@aleinu-2: ואנחנו',
      'aleinu@aleinuRoshChodesh-2: ואנחנו',
    ]);
    expect(only(placed('edot', 'mincha'), REST)).toEqual([
      'amidahStart@amidah-2: אדני',
      'modimDerabbanan@amidah-45: מודים',
      'aleinu@aleinu-2: ואנחנו',
    ]);
    expect(only(placed('edot', 'maariv'), REST)).toEqual(['amidahStart@amidah-2: אדני', 'aleinu@aleinu-2: ואנחנו']);
  });

  it('marks the Rosh Chodesh Musaf like the weekday Amidah', () => {
    const musaf = (n: Nusach) => amidahIn(placed(n, 'shacharit'), 'musafRoshChodesh');
    // Ashkenaz Musaf writes the Name as ה' and puts "ברוך אתה ה'" / "מגן אברהם" in separate rows.
    expect(musaf('ashkenaz')).toEqual([
      'avot-baruch@musafRoshChodesh-4: ברוך',
      'avot-atah@musafRoshChodesh-4: אתה',
      "avot-name@musafRoshChodesh-4: ה'",
      'magenAvraham-baruch@musafRoshChodesh-6: ברוך',
      'magenAvraham-atah@musafRoshChodesh-6: אתה',
      "magenAvraham-name@musafRoshChodesh-6: ה'",
      'kedushah-feet@musafRoshChodesh-15: נקדש',
      'kedushah-kadosh@musafRoshChodesh-16: קדוש',
      'kedushah-baruch@musafRoshChodesh-18: ברוך',
      'kedushah-yimloch@musafRoshChodesh-20: ימלך',
      'modim-bow@musafRoshChodesh-36: מודים',
      "modim-name@musafRoshChodesh-36: ה'",
      'modim-bow@musafRoshChodesh-41: מודים',
      'hatovShimcha-baruch@musafRoshChodesh-52: ברוך',
      'hatovShimcha-atah@musafRoshChodesh-52: אתה',
      "hatovShimcha-name@musafRoshChodesh-52: ה'.",
      ...OSEH('musafRoshChodesh-79'),
    ]);
    expect(musaf('edot')).toEqual([
      ...AVOT_E.map((p) => p.replace('amidah-3', 'musafRoshChodesh-4')),
      'kedushah-feet@musafRoshChodesh-8: כתר',
      'kedushah-kadosh@musafRoshChodesh-8: קדוש',
      'kedushah-baruch@musafRoshChodesh-8: ברוך',
      'kedushah-yimloch@musafRoshChodesh-8: ימלך',
      'modim-bow@musafRoshChodesh-16: מודים',
      'modim-name@musafRoshChodesh-16: יהוה',
      'hatovShimcha-baruch@musafRoshChodesh-21: ברוך',
      'hatovShimcha-atah@musafRoshChodesh-21: אתה',
      'hatovShimcha-name@musafRoshChodesh-21: יהוה',
      ...OSEH('musafRoshChodesh-40'),
    ]);
  });

  it('marks every Kaddish, but not Brich Shmei or Leshem Yichud', () => {
    const KADDISH = /^kaddish-/;
    for (const n of ['ashkenaz', 'edot'] as Nusach[]) {
      for (const s of ['shacharit', 'mincha', 'maariv'] as ServiceId[]) {
        const list = only(placed(n, s), KADDISH);
        const count = (id: string) => list.filter((p) => p.startsWith(`${id}@`)).length;
        const yitgadal = count('kaddish-yitgadal');
        expect(yitgadal).toBeGreaterThan(0);
        for (const id of ['kaddish-yehei', 'kaddish-yitbarach', 'kaddish-brichHu']) expect(count(id)).toBe(yitgadal);
        // Only full Kaddish (not half Kaddish) ends with עושה שלום.
        expect(count('kaddish-osehShalom')).toBeLessThan(yitgadal);
      }
    }
    // A full Kaddish, one row per line (Ashkenaz), and one row for all of it (Edot).
    expect(only(placed('ashkenaz', 'shacharit'), KADDISH).filter((p) => p.includes('@kaddishShalem-'))).toEqual([
      'kaddish-yitgadal@kaddishShalem-1: יתגדל',
      'kaddish-yehei@kaddishShalem-3: יהא',
      'kaddish-yitbarach@kaddishShalem-4: יתברך',
      'kaddish-brichHu@kaddishShalem-4: בריך',
      'kaddish-osehShalom@kaddishShalem-8: עושה',
    ]);
    expect(only(placed('edot', 'shacharit'), KADDISH).filter((p) => /@kaveh-1[46]:/.test(p))).toEqual([
      'kaddish-yitgadal@kaveh-14: יתגדל',
      'kaddish-yehei@kaveh-14: יהא',
      'kaddish-yitbarach@kaveh-14: יתברך.',
      'kaddish-brichHu@kaveh-14: בריך',
      'kaddish-osehShalom@kaveh-16: עושה',
    ]);
    // The leader's line and the congregation's "[בריך הוא]" in one row: one triangle.
    expect(only(placed('ashkenaz', 'mincha'), KADDISH).filter((p) => p.includes('@halfKaddish-'))).toEqual([
      'kaddish-yitgadal@halfKaddish-1: יתגדל',
      'kaddish-yehei@halfKaddish-1: יהא',
      'kaddish-yitbarach@halfKaddish-1: יתברך',
      'kaddish-brichHu@halfKaddish-1: בריך',
    ]);
    // Brich Shmei (torahReading-7) says "דקודשא בריך הוא" too.
    expect(placed('ashkenaz', 'shacharit').some((p) => p.includes('@torahReading-7:'))).toBe(false);
    // Edot Maariv: Kaddish's עושה שלום gets the Kaddish mark, not the Amidah's.
    expect(placed('edot', 'maariv').filter((p) => /@amidah-(66|70):/.test(p) && p.includes('osehShalom'))).toEqual([
      'kaddish-osehShalom@amidah-66: עושה',
      'kaddish-osehShalom@amidah-70: עושה',
    ]);
  });

  it('marks the other services', () => {
    const all = (n: Nusach, s: ServiceId) => only(placed(n, s), /^(?!kaddish-)/);
    expect(all('ashkenaz', 'kriatShemaAlHamita')).toEqual([
      'shemaEyes@kriatShemaAlHamita-4: שמע',
      'baruchShemQuiet@kriatShemaAlHamita-6: ברוך',
    ]);
    // Edot repeats "ברוך שם" after Ana BeKoach (29): only the Shema's gets the Shema mark.
    expect(all('edot', 'kriatShemaAlHamita')).toEqual([
      'shemaEyes@kriatShemaAlHamita-9: שמע',
      'baruchShemQuiet@kriatShemaAlHamita-10: ברוך',
    ]);
    expect(all('ashkenaz', 'birkatHamazon')).toEqual(['birkatHamazonSit@birkatHamazon-22: ברוך']);
    expect(all('edot', 'birkatHamazon')).toEqual([
      'mayimAcharonim@birkatHamazon-3: למנצח',
      'birkatHamazonSit@birkatHamazon-16: ברוך',
    ]);
    expect(all('ashkenaz', 'brachotFood')).toEqual([2, 3, 4, 5, 6, 7].map((n) => `foodRightHand@brachot-${n}: ברוך`));
    // Not the after-blessing (13) or Shehecheyanu (21).
    expect(all('edot', 'brachotFood')).toEqual([3, 5, 7, 9, 11, 15, 17, 19].map((n) => `foodRightHand@brachot-${n}: ברוך`));
    expect(all('ashkenaz', 'havdalah')).toEqual([
      'havdalahCup@havdalah-1: הנה',
      'havdalahSpices@havdalah-13: ברוך',
      'havdalahFire@havdalah-15: ברוך',
    ]);
    expect(all('edot', 'havdalah')).toEqual([
      'havdalahCup@havdalah-5: כוס',
      'havdalahSpices@havdalah-12: ברוך',
      'havdalahFire@havdalah-14: ברוך',
    ]);
    expect(all('ashkenaz', 'birkatHalevana')).toEqual([
      'levanaBlessing@birkatHalevana-4: ברוך',
      'levanaToes@birkatHalevana-6: כשם',
      'levanaShalom@birkatHalevana-10: שלום',
    ]);
    expect(all('edot', 'birkatHalevana')).toEqual([
      'levanaLook@birkatHalevana-6: כי',
      'levanaBlessing@birkatHalevana-9: ברוך',
      'levanaToes@birkatHalevana-13: כשם',
      'levanaShalom@birkatHalevana-26: שלום',
    ]);
    expect(all('ashkenaz', 'chanukahLights')).toEqual(['chanukahHaneirot@brachot-1: הנרות']);
    expect(all('edot', 'chanukahLights')).toEqual(['chanukahHaneirot@chanukahLights-9: הנרות']);
    expect(only(placed('ashkenaz', 'maariv'), /^omerStand$/)).toEqual(['omerStand@sefiratHaomer-5: ברוך']);
    expect(only(placed('edot', 'maariv'), /^omerStand$/)).toEqual(['omerStand@sefiratHaomer-4: ברוך']);
    expect(all('ashkenaz', 'tefilatHaderech')).toEqual(['tefilatHaderech@tefilatHaderech-1: יהי']);
    expect(all('edot', 'tefilatHaderech')).toEqual(['tefilatHaderech@tefilatHaderech-3: יהי']);
  });

  it('marks Me\'ein Shalosh, mayim acharonim, the Torah reading, Birkat Kohanim and the lulav (task 089)', () => {
    const all = (n: Nusach, s: ServiceId) => only(placed(n, s), /^(?!kaddish-)/);
    expect(all('ashkenaz', 'meeinShalosh')).toEqual(['meeinShaloshSit@meeinShalosh-1: ברוך']);
    expect(all('edot', 'meeinShalosh')).toEqual(['meeinShaloshSit@meeinShalosh-2: ברוך']);
    // Mayim acharonim (Edot only: its note says to wash, then say Lamnatzeach) is checked with the other services.
    // Ashkenaz raises the scroll after the reading, Edot before; the morning Torah blessings stay unmarked.
    const torah = /^torah(Hagbaha|Oleh)/;
    expect(only(placed('ashkenaz', 'shacharit'), torah)).toEqual([
      'torahOlehBarchu@torahReading-17: ברכו',
      'torahOlehTurn@torahReading-21: ברוך',
      'torahOlehAfter@torahReading-23: ברוך',
      'torahHagbaha@torahReading-35: וזאת',
    ]);
    expect(only(placed('edot', 'shacharit'), torah)).toEqual([
      'torahHagbaha@torahReading-9: וזאת',
      'torahOlehBarchu@torahReading-12: ברכו',
      'torahOlehAfter@torahReading-18: ברוך',
    ]);
    // Birkat Kohanim: Ashkenaz Mincha prints it as a note, so no mark there.
    const kohanim = /^birkatKohanim/;
    expect(only(placed('ashkenaz', 'shacharit'), kohanim)).toEqual([
      'birkatKohanim@amidahBirkatKohanim-3: אלהינו',
      'birkatKohanim@musafRoshChodesh-54: אלהינו',
    ]);
    expect(only(placed('ashkenaz', 'mincha'), kohanim)).toEqual([]);
    expect(only(placed('edot', 'shacharit'), kohanim)).toEqual([
      'birkatKohanimFace@amidah-51: ברכת',
      'birkatKohanimNoKohanim@amidah-60: אלהינו',
      'birkatKohanimFace@musafRoshChodesh-22: ברכת',
      'birkatKohanimNoKohanim@musafRoshChodesh-31: אלהינו',
    ]);
    expect(only(placed('edot', 'mincha'), kohanim)).toEqual([
      'birkatKohanimFace@amidah-51: ברכת',
      'birkatKohanimNoKohanim@amidah-60: אלהינו',
    ]);
    // Lulav: the first Hodu, each Ana hoshi'a na, and the doubled Hodu at the end (Edot prints the
    // repeats as instructions, which are not marked; nor are the Ashkenaz congregation's Hodu notes).
    const lulav = /^lulav/;
    expect(only(placed('ashkenaz', 'shacharit', true, true), lulav)).toEqual([
      'lulavHodu@hallel-8: הודו',
      'lulavAna@hallel-16: אנא',
      'lulavAna@hallel-17: אנא',
      'lulavHoduEnd@hallel-20: הודו',
      'lulavHoduEnd@hallel-20: הודו',
    ]);
    expect(only(placed('edot', 'shacharit', true, true), lulav)).toEqual([
      'lulavHodu@hallel-15: הודו',
      'lulavAna@hallel-21: אנא',
      'lulavAna@hallel-21: אנא',
      'lulavHoduEnd@hallel-23: הודו',
    ]);
  });

  it('places the lulav marks only on Sukkot', () => {
    for (const n of ['ashkenaz', 'edot'] as Nusach[]) {
      expect(only(placed(n, 'shacharit'), /^lulav/)).toEqual([]);
    }
  });

  it('marks chatanu and pashanu in Selach Lanu, only on days when Tachanun is said', () => {
    const selach = /^selachLanu/;
    for (const s of ['shacharit', 'mincha', 'maariv'] as ServiceId[]) {
      expect(only(placed('ashkenaz', s, true, false, true), selach)).toEqual([
        'selachLanu-chatanu@amidahForgiveness-1: חטאנו',
        'selachLanu-pashanu@amidahForgiveness-1: פשענו',
      ]);
      expect(only(placed('ashkenaz', s), selach)).toEqual([]);
      expect(only(placed('edot', s), selach)).toEqual([]);
    }
    const edot = { shacharit: 13, mincha: 12, maariv: 13 } as const;
    for (const [s, n] of Object.entries(edot)) {
      expect(only(placed('edot', s as ServiceId, true, false, true), selach)).toEqual([
        `selachLanu-chatanu@amidah-${n}: חטאנו`,
        `selachLanu-pashanu@amidah-${n}: פשענו`,
      ]);
    }
  });

  it('finds the same words without nikud in every service', () => {
    for (const n of ['ashkenaz', 'edot'] as Nusach[]) {
      for (const s of Object.keys(FIXTURE[n]) as ServiceId[]) {
        expect(placed(n, s, false)).toEqual(placed(n, s));
      }
    }
  });
});

describe('action marks content', () => {
  it('gives every mark bilingual action text and a source, and a valid word', () => {
    for (const m of ACTION_MARKS) {
      expect(m.action.en.trim()).not.toBe('');
      expect(m.action.he.trim()).not.toBe('');
      expect(m.source.trim()).not.toBe('');
      expect(m.anchorHe).toMatch(/^[\u05D0-\u05EA ]+$/);
      expect(m.at ?? 0).toBeLessThan(m.anchorHe.split(' ').length);
    }
  });
});

describe('splitActionMarks and prayerWords', () => {
  it('splits placeholders out of the text', () => {
    expect(splitActionMarks('\uE000ברוך \uE001אתה')).toEqual([0, 'ברוך ', 1, 'אתה']);
    expect(splitActionMarks('ברוך')).toEqual(['ברוך']);
    expect(withoutActionMarks('\uE000ברוך')).toBe('ברוך');
  });

  it('skips headings and (asides) and reads the Name in its standard spelling', () => {
    const words = prayerWords({
      kind: 'text',
      runs: [
        { text: 'כותרת ', style: 'heading' },
        { text: 'עֹשֶׂה (בעשי"ת הַשָּׁלוֹם) שָׁלוֹם יֹהֵוָהֵ', style: 'normal' },
      ],
      footnotes: [],
    });
    expect(words.map((w) => w.token)).toEqual(['עשה', 'שלום', 'יהוה']);
    expect(words[0].start).toBe(6);
  });

  it('skips instructions, even ones that quote an anchor', () => {
    const seg = parseSegment('<small>יאמר עשה שלום</small> עֹשֶׂה שָׁלוֹם בִּמְרוֹמָיו', 'he');
    expect(seg.runs.map((r) => r.style)).toEqual(['instruction', 'normal']);
    const words = prayerWords(seg);
    expect(words.map((w) => w.token)).toEqual(['עשה', 'שלום', 'במרומיו']);
    expect(words[0].start).toBe(seg.runs[0].text.length + 1);
    const [rows] = withActionMarks(
      [{ id: 'amidahConcluding', rows: [{ key: 'k', index: 1, he: seg, en: null, insert: false }] }],
      'ashkenaz',
      'shacharit',
    );
    const row = rows[0] as SiddurRow;
    expect(row.actions!.map((a) => a.id)).toEqual(['osehShalom-left']);
    expect(row.he!.runs[0].text).toBe(seg.runs[0].text);
  });

  it('keeps a large letter inside a word and drops instruction letters joined to one', () => {
    // שמ<big>ע</big> … אח<big>ד</big> (large letters are parsed as headings), and ⟦ל⟧אמת.
    const shema = prayerWords(parseSegment('<b>שְׁמַ<big>ע</big> יִשְׂרָאֵל יְהֹוָה אֱלֹהֵֽינוּ יְהֹוָה אֶחָ<big>ד</big>:</b>', 'he'));
    expect(shema.map((w) => w.token)).toEqual(['שמע', 'ישראל', 'יהוה', 'אלהינו', 'יהוה', 'אחד']);
    expect(shema[0].start).toBe(0);
    const emet = prayerWords({
      kind: 'text',
      runs: [
        { text: 'אֱלֹהֵיכֶם', style: 'normal' },
        { text: ' ל', style: 'instruction' },
        { text: 'אֱמֶת', style: 'normal' },
      ],
      footnotes: [],
    });
    expect(emet.map((w) => w.token)).toEqual(['אלהיכם', 'אמת']);
    expect(emet[1].start).toBe('אֱלֹהֵיכֶם ל'.length);
  });
});
