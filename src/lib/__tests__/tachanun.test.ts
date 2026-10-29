import { HDate, months } from '@hebcal/core';

import en from '../../i18n/en.json';
import he from '../../i18n/he.json';
import { dayIn, Loc } from '../calendar';
import { resolveService, type Nusach, type SiddurSectionId } from '../siddur';
import {
  getSiddurFlags,
  tachanunDay,
  tachanunReason,
  type Service,
  type TachanunReasonKey,
  type Tradition,
} from '../siddurFlags';
import type { SiddurRow } from '../siddurReader';
import { tachanunNote, withTachanunNote } from '../tachanun';

const { NISAN, IYYAR, SIVAN, TAMUZ, AV, ELUL, TISHREI, CHESHVAN, KISLEV, TEVET, SHVAT, ADAR_I, ADAR_II } = months;

const JERUSALEM: Loc = { latitude: 31.778, longitude: 35.235, timeZone: 'Asia/Jerusalem', elevation: 754, israel: true };
const NEW_YORK: Loc = { latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York', israel: false };

// Local Shacharit (~08-09) and Mincha (~14-15) as UTC hours, as in siddurFlags.test.
const HOURS: Record<string, Record<'shacharit' | 'mincha' | 'maariv', number>> = {
  'Asia/Jerusalem': { shacharit: 6, mincha: 12, maariv: 18 },
  'America/New_York': { shacharit: 13, mincha: 19, maariv: 26 },
};

/** The moment of `service` on Hebrew day d/month/year at `loc`. */
function at(d: number, month: number, year: number, service: Service, loc: Loc = JERUSALEM): Date {
  const g = new HDate(d, month, year).greg();
  const midnight = Date.UTC(g.getFullYear(), g.getMonth(), g.getDate());
  return new Date(midnight + HOURS[loc.timeZone][service as 'shacharit'] * 3600 * 1000);
}

type Case = [
  label: string,
  day: [number, number, number],
  service: Service,
  tradition: Tradition,
  loc: Loc,
  /** null = Tachanun is said; otherwise "today:key" or "tonight:key". */
  expected: string | null,
];

const A: Tradition = 'ashkenazi';
const S: Tradition = 'sephardi';
const J = JERUSALEM;
const NY = NEW_YORK;

// 5786 is a plain year (Purim 14 Adar); 5787 a leap year (Purim Katan 14-15 Adar I).
const CASES: Case[] = [
  ['ordinary Tuesday, Shacharit', [23, CHESHVAN, 5787], 'shacharit', A, J, null],
  ['ordinary Tuesday, Mincha', [23, CHESHVAN, 5787], 'mincha', S, NY, null],
  ['Friday Shacharit', [26, CHESHVAN, 5787], 'shacharit', A, J, null],
  ['Friday Mincha: Shabbat tonight (SA 267:1)', [26, CHESHVAN, 5787], 'mincha', S, J, 'tonight:shabbat'],
  ['Mincha before Rosh Chodesh', [29, CHESHVAN, 5787], 'mincha', A, NY, 'tonight:roshChodesh'],
  ['Rosh Chodesh, second day', [1, KISLEV, 5787], 'shacharit', S, J, 'today:roshChodesh'],
  ['Shacharit before Chanukah', [24, KISLEV, 5786], 'shacharit', A, J, null],
  ['Mincha before Chanukah (Rema 131:6)', [24, KISLEV, 5786], 'mincha', A, J, 'tonight:chanukah'],
  ['Chanukah, 28 Kislev', [28, KISLEV, 5787], 'shacharit', S, NY, 'today:chanukah'],
  ['10 Tevet', [10, TEVET, 5787], 'shacharit', A, J, null],
  ['Mincha before Tu BiShvat (MB 131:32)', [14, SHVAT, 5786], 'mincha', A, J, 'tonight:tuBishvat'],
  ['Mincha before Tu BiShvat, Sephardi (Kaf HaChaim 131:101)', [14, SHVAT, 5786], 'mincha', S, J, 'tonight:tuBishvat'],
  ['Tu BiShvat', [15, SHVAT, 5786], 'shacharit', S, J, 'today:tuBishvat'],
  ['Mincha before Purim Katan (MB 131:33)', [13, ADAR_I, 5784], 'mincha', A, J, 'tonight:purimKatan'],
  ['Purim Katan, 15 Adar I (SA 697:1)', [15, ADAR_I, 5787], 'shacharit', S, NY, 'today:purimKatan'],
  ['Ta\'anit Esther Mincha: Purim tonight', [13, ADAR_II, 5787], 'mincha', A, NY, 'tonight:purim'],
  ['Shushan Purim', [15, ADAR_II, 5787], 'shacharit', A, J, 'today:purim'],
  ['Mincha before Rosh Chodesh Nisan', [29, ADAR_I, 5786], 'mincha', S, J, 'tonight:roshChodesh'],
  ['Nisan (SA 429:2)', [11, NISAN, 5786], 'shacharit', A, J, 'today:nisan'],
  ['Chol HaMoed Pesach', [18, NISAN, 5786], 'shacharit', A, NY, 'today:cholHamoed'],
  ['Mincha before Pesach Sheni, Ashkenazi: said', [13, IYYAR, 5786], 'mincha', A, J, null],
  ['Mincha before Pesach Sheni, Sephardi (Kaf HaChaim 131:101)', [13, IYYAR, 5786], 'mincha', S, J, 'tonight:pesachSheni'],
  ['Pesach Sheni', [14, IYYAR, 5786], 'shacharit', A, J, 'today:pesachSheni'],
  ['Mincha before Lag BaOmer (MB 493:9)', [17, IYYAR, 5786], 'mincha', A, J, 'tonight:lagBaOmer'],
  ['Mincha before Lag BaOmer, Sephardi', [17, IYYAR, 5786], 'mincha', S, NY, 'tonight:lagBaOmer'],
  ['Lag BaOmer', [18, IYYAR, 5786], 'shacharit', S, J, 'today:lagBaOmer'],
  ['Second day of Shavuot in Israel: a weekday, no Tachanun', [7, SIVAN, 5785], 'shacharit', A, J, 'today:sivan'],
  ['Second day of Shavuot outside Israel: Yom Tov', [7, SIVAN, 5785], 'shacharit', A, NY, 'today:yomTov'],
  ['12 Sivan (MB 131:36; Kaf HaChaim 131:107)', [12, SIVAN, 5786], 'shacharit', S, NY, 'today:sivan'],
  ['13 Sivan: said again', [13, SIVAN, 5786], 'shacharit', A, NY, null],
  ['17 Tammuz Mincha', [17, TAMUZ, 5786], 'mincha', A, J, null],
  ['Mincha before Tisha B\'Av (SA 552:12)', [8, AV, 5787], 'mincha', S, J, 'tonight:tishaBav'],
  ['Tisha B\'Av (SA 559:4)', [9, AV, 5787], 'shacharit', A, J, 'today:tishaBav'],
  ['Tisha B\'Av Mincha', [9, AV, 5787], 'mincha', A, NY, 'today:tishaBav'],
  ['10 Av: said', [10, AV, 5787], 'shacharit', A, J, null],
  ['Mincha before Tu B\'Av', [14, AV, 5787], 'mincha', A, J, 'tonight:tuBav'],
  ['Tu B\'Av', [15, AV, 5787], 'shacharit', S, J, 'today:tuBav'],
  ['Mincha before Erev Rosh Hashana: said (MB 131:33)', [28, ELUL, 5786], 'mincha', A, J, null],
  ['Erev Rosh Hashana Shacharit (Rema 581:3)', [29, ELUL, 5786], 'shacharit', S, J, 'today:erevRoshHashana'],
  ['Fast of Gedaliah Mincha', [3, TISHREI, 5787], 'mincha', A, J, null],
  ['Mincha before Erev Yom Kippur: said (MB 131:33)', [8, TISHREI, 5786], 'mincha', A, J, null],
  ['Mincha before Erev Yom Kippur, Sephardi (Kaf HaChaim 131:101)', [8, TISHREI, 5786], 'mincha', S, NY, null],
  ['Erev Yom Kippur (SA 604:2)', [9, TISHREI, 5787], 'shacharit', A, J, 'today:erevYomKippur'],
  ['Between Yom Kippur and Sukkot', [12, TISHREI, 5787], 'shacharit', A, J, 'today:tishrei'],
  ['Chol HaMoed Sukkot', [17, TISHREI, 5787], 'shacharit', S, J, 'today:cholHamoed'],
  ['After Isru Chag, to the end of Tishrei (Kaf HaChaim 131:98)', [25, TISHREI, 5787], 'shacharit', S, NY, 'today:tishrei'],
  ['After Isru Chag, Ashkenazi', [25, TISHREI, 5787], 'shacharit', A, J, 'today:tishrei'],
  ['2 Cheshvan: said again', [2, CHESHVAN, 5787], 'shacharit', A, J, null],
];

describe('tachanunReason', () => {
  it.each(CASES)('%s', (_label, [d, m, y], service, tradition, loc, expected) => {
    const date = at(d, m, y, service, loc);
    const r = tachanunReason(date, loc, tradition, service);
    expect(r ? `${r.when}:${r.reason}` : null).toBe(expected);
    expect(getSiddurFlags(date, loc, tradition, service).tachanun).toBe(expected === null);
    expect(tachanunDay(date, loc, tradition, service)).toBe(expected === null);
  });

  it('has no reason at Maariv or Birkat Hamazon, which have no Tachanun', () => {
    expect(tachanunReason(at(23, CHESHVAN, 5787, 'maariv'), J, A, 'maariv')).toBeNull();
    expect(getSiddurFlags(at(23, CHESHVAN, 5787, 'maariv'), J, A, 'maariv').tachanun).toBe(false);
  });

  it('checks the cases on the right weekdays', () => {
    expect(new HDate(26, CHESHVAN, 5787).getDay()).toBe(5);
    expect(new HDate(9, AV, 5787).getDay()).not.toBe(6);
    expect(new HDate(8, TISHREI, 5786).getDay()).not.toBe(5);
    expect(new HDate(28, ELUL, 5786).getDay()).not.toBe(5);
    expect(new HDate(13, IYYAR, 5786).getDay()).not.toBe(5);
  });
});

describe('lamenatzeach', () => {
  const lam = (d: number, m: number, y: number, tradition: Tradition = A, loc: Loc = J) =>
    getSiddurFlags(at(d, m, y, 'shacharit', loc), loc, tradition, 'shacharit').lamenatzeach;

  it('Ashkenazim: said on many days without Tachanun (MB 131:35)', () => {
    expect(lam(23, CHESHVAN, 5787)).toBe(true);
    expect(lam(18, IYYAR, 5786)).toBe(true); // Lag BaOmer
    expect(lam(14, IYYAR, 5786)).toBe(true); // Pesach Sheni
    expect(lam(15, AV, 5787)).toBe(true); // Tu B'Av
    expect(lam(15, SHVAT, 5786)).toBe(true); // Tu BiShvat
    expect(lam(10, SIVAN, 5786)).toBe(true);
    expect(lam(11, NISAN, 5786)).toBe(true);
    expect(lam(29, ELUL, 5786)).toBe(true); // Erev Rosh Hashana
    expect(lam(12, TISHREI, 5787)).toBe(true);
  });

  it('Ashkenazim: omitted on its own list of days', () => {
    expect(lam(1, KISLEV, 5787)).toBe(false); // Rosh Chodesh
    expect(lam(28, KISLEV, 5787)).toBe(false); // Chanukah
    expect(lam(14, ADAR_II, 5787)).toBe(false); // Purim (Rema 693:3)
    expect(lam(15, ADAR_II, 5787)).toBe(false); // Shushan Purim
    expect(lam(14, ADAR_I, 5787)).toBe(false); // Purim Katan (SA 697:1)
    expect(lam(14, NISAN, 5786)).toBe(false); // Erev Pesach (Rema 429:2)
    expect(lam(18, NISAN, 5786, A, NY)).toBe(false); // Chol HaMoed
    expect(lam(9, TISHREI, 5787)).toBe(false); // Erev Yom Kippur (Rema 604:2)
    expect(lam(9, AV, 5787)).toBe(false); // Tisha B'Av (Rema 559:4)
  });

  it('Sephardim: omitted whenever Tachanun is (Kaf HaChaim 131:37)', () => {
    expect(lam(23, CHESHVAN, 5787, S)).toBe(true);
    expect(lam(18, IYYAR, 5786, S)).toBe(false);
    expect(lam(15, AV, 5787, S)).toBe(false);
    expect(lam(11, NISAN, 5786, S)).toBe(false);
  });

  it('is only at Shacharit', () => {
    expect(getSiddurFlags(at(23, CHESHVAN, 5787, 'mincha'), J, A, 'mincha').lamenatzeach).toBe(false);
  });
});

describe('avinuMalkeinu', () => {
  const am = (d: number, m: number, y: number, service: Service, tradition: Tradition = A) =>
    getSiddurFlags(at(d, m, y, service), J, tradition, service).avinuMalkeinu;

  it('Ten Days and, for Ashkenazim, public fasts, when Tachanun is said', () => {
    expect(am(5, TISHREI, 5787, 'shacharit')).toBe(true);
    expect(am(8, TISHREI, 5786, 'mincha')).toBe(true);
    expect(am(5, TISHREI, 5787, 'shacharit', S)).toBe(true);
    expect(am(10, TEVET, 5787, 'shacharit')).toBe(true);
    expect(am(10, TEVET, 5787, 'mincha')).toBe(true);
    expect(am(10, TEVET, 5787, 'shacharit', S)).toBe(false);
    expect(am(23, CHESHVAN, 5787, 'shacharit')).toBe(false);
  });

  it('not when Tachanun is omitted: Tisha B\'Av, Ta\'anit Esther Mincha, Friday Mincha', () => {
    expect(am(9, AV, 5787, 'shacharit')).toBe(false);
    expect(am(13, ADAR_II, 5787, 'mincha')).toBe(false);
    // 7 Tishrei 5787 is a Friday (Rosh Hashana Sat-Sun): Mincha before Shabbat Shuva (MB 602:3).
    expect(new HDate(7, TISHREI, 5787).getDay()).toBe(5);
    expect(am(7, TISHREI, 5787, 'shacharit')).toBe(true);
    expect(am(7, TISHREI, 5787, 'mincha')).toBe(false);
  });

  it('Erev Yom Kippur: omitted, but said at Shacharit on a Friday by Ashkenazim (Rema 604:2)', () => {
    expect(am(9, TISHREI, 5787, 'shacharit')).toBe(false); // Sunday
    expect(new HDate(9, TISHREI, 5785).getDay()).toBe(5);
    expect(am(9, TISHREI, 5785, 'shacharit')).toBe(true);
    expect(am(9, TISHREI, 5785, 'mincha')).toBe(false);
    expect(am(9, TISHREI, 5785, 'shacharit', S)).toBe(false);
  });
});

describe('Tachanun sections per nusach', () => {
  const included = (nusach: Nusach, service: 'shacharit' | 'mincha', date: Date, loc: Loc) => {
    const tradition: Tradition = nusach === 'ashkenaz' ? A : S;
    const flags = getSiddurFlags(date, loc, tradition, service);
    return resolveService(nusach, service, flags, dayIn(date, loc.timeZone).getDay());
  };
  const has = (nusach: Nusach, service: 'shacharit' | 'mincha', date: Date, loc: Loc, id: SiddurSectionId) =>
    included(nusach, service, date, loc).some((r) => r.section.id === id && r.include);

  const DAYS: [string, Date, 'shacharit' | 'mincha', Loc, boolean][] = [
    ['ordinary Monday Shacharit', at(22, CHESHVAN, 5787, 'shacharit'), 'shacharit', J, true],
    ['ordinary Tuesday Mincha', at(23, CHESHVAN, 5787, 'mincha'), 'mincha', NY, true],
    ['Rosh Chodesh Shacharit', at(1, KISLEV, 5787, 'shacharit'), 'shacharit', J, false],
    ['Friday Mincha', at(26, CHESHVAN, 5787, 'mincha'), 'mincha', J, false],
    ['Lag BaOmer Shacharit', at(18, IYYAR, 5786, 'shacharit'), 'shacharit', NY, false],
    ['Mincha before Erev Yom Kippur', at(8, TISHREI, 5786, 'mincha'), 'mincha', J, true],
    ['25 Tishrei Shacharit', at(25, TISHREI, 5787, 'shacharit'), 'shacharit', J, false],
  ];

  it.each(DAYS)('Ashkenaz: %s', (_l, date, service, loc, said) => {
    const ids: SiddurSectionId[] = service === 'shacharit' ? ['vidui', 'nefilatApayim', 'shomerYisrael'] : ['tachanun'];
    for (const id of ids) expect(has('ashkenaz', service, date, loc, id)).toBe(said);
  });

  it.each(DAYS)('Edot: %s', (_l, date, service, loc, said) => {
    const vidui = included('edot', service, date, loc).find((r) => r.section.id === 'vidui')!;
    if (service === 'shacharit') expect(vidui.include).toBe(said);
    // Mincha keeps the section for its Kaddishes; the confession itself (segments 1-10) follows Tachanun.
    else expect(vidui.include && vidui.segmentFilter!(1, '')).toBe(said);
  });

  it('Ashkenaz Lamenatze\'ach on Lag BaOmer, Edot not', () => {
    const date = at(18, IYYAR, 5786, 'shacharit');
    expect(has('ashkenaz', 'shacharit', date, J, 'lamenatzeach')).toBe(true);
    const ashrei = included('edot', 'shacharit', date, J).find((r) => r.section.id === 'ashrei')!;
    expect(ashrei.segmentFilter!(6, '')).toBe(false);
    const plain = included('edot', 'shacharit', at(22, CHESHVAN, 5787, 'shacharit'), J).find((r) => r.section.id === 'ashrei')!;
    expect(plain.segmentFilter!(6, '')).toBe(true);
  });
});

describe('tachanunNote', () => {
  it('names the day, or the reminder when Tachanun is said', () => {
    expect(tachanunNote(null)).toEqual({ key: 'siddur.tachanunNote.said', source: 'SA OC 131:4' });
    expect(tachanunNote({ when: 'today', reason: 'roshChodesh' })).toEqual({
      key: 'siddur.tachanunNote.today',
      reasonKey: 'siddur.tachanunNote.reasons.roshChodesh',
      source: 'SA OC 131:6',
    });
    expect(tachanunNote({ when: 'tonight', reason: 'tishaBav' }).source).toBe('SA OC 552:12');
  });

  it('has an English and Hebrew name for every reason', () => {
    const keys: TachanunReasonKey[] = [
      'shabbat', 'yomTov', 'roshChodesh', 'cholHamoed', 'chanukah', 'purim', 'purimKatan', 'tishaBav',
      'erevRoshHashana', 'erevYomKippur', 'nisan', 'pesachSheni', 'lagBaOmer', 'sivan', 'tuBav', 'tuBishvat', 'tishrei',
    ];
    for (const k of keys) {
      expect(en.siddur.tachanunNote.reasons[k]).toBeTruthy();
      expect(he.siddur.tachanunNote.reasons[k]).toBeTruthy();
    }
  });
});

describe('withTachanunNote', () => {
  const row = (key: string): SiddurRow => ({ key, index: 1, he: null, en: null, insert: false });
  const text = { en: 'No Tachanun today: Rosh Chodesh.', he: 'אין תחנון היום: ראש חודש.', source: 'SA OC 131:6' };

  it('opens the first Tachanun section when it is shown', () => {
    const out = withTachanunNote(
      [{ id: 'amidahConcluding', rows: [row('a')] }, { id: 'vidui', rows: [row('v')] }],
      'ashkenaz',
      'shacharit',
      text,
    );
    expect(out[1].map((r) => r.key)).toEqual(['vidui-tachanun', 'v']);
    expect(out[1][0]).toMatchObject({ note: true, en: { kind: 'instruction', footnotes: ['SA OC 131:6'] } });
  });

  it('else ends the last section before where it would be', () => {
    const out = withTachanunNote(
      [{ id: 'hallel', rows: [row('h')] }, { id: 'halfKaddish', rows: [row('k')] }],
      'ashkenaz',
      'shacharit',
      text,
    );
    expect(out.map((rows) => rows.map((r) => r.key))).toEqual([['h', 'vidui-tachanun'], ['k']]);
  });

  it('leaves services without Tachanun alone', () => {
    const out = withTachanunNote([{ id: 'aleinu', rows: [row('x')] }], 'edot', 'maariv', text);
    expect(out).toEqual([[row('x')]]);
  });
});
