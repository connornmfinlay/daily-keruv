import { dayIn, getZmanim, type Loc } from '../calendar';
import { resolveService, siddurContent, type Nusach, type ServiceId } from '../siddur';
import { getSiddurFlags } from '../siddurFlags';

const jerusalem: Loc = {
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  israel: true,
};
const newYork: Loc = {
  latitude: 40.7128,
  longitude: -74.006,
  timeZone: 'America/New_York',
  israel: false,
};

function resolve(
  date: Date,
  service: 'mincha' | 'maariv',
  loc = jerusalem,
  nusach: Nusach = 'ashkenaz',
) {
  return resolveService(
    nusach,
    service,
    getSiddurFlags(date, loc, nusach === 'edot' ? 'sephardi' : 'ashkenazi', service),
    dayIn(date, loc.timeZone).getDay(),
  );
}

it.each([jerusalem, newYork])(
  'Motzaei Shabbat starts at local nightfall and ends at dawn ($timeZone)',
  (loc) => {
    const saturday = new Date('2026-11-07T12:00:00Z');
    const nightfall = getZmanim(saturday, loc).tzeit!;
    const dawn = getZmanim(new Date('2026-11-08T12:00:00Z'), loc).alotHaShachar!;
    for (const [at, expected] of [
      [new Date(nightfall.getTime() - 1), false],
      [nightfall, true],
      [new Date(dawn.getTime() - 1), true],
      [dawn, false],
      [new Date('2026-11-08T23:00:00Z'), false],
      [new Date('2026-11-06T23:00:00Z'), false],
    ] as const) {
      expect(resolve(at, 'maariv', loc).find((r) => r.section.id === 'viyehiNoam')!.include).toBe(
        expected,
      );
      const edot = resolve(at, 'maariv', loc, 'edot').find((r) => r.section.id === 'amidah')!;
      expect(edot.segmentFilter!(58, '')).toBe(expected);
      expect(edot.segmentFilter!(63, '')).toBe(true); // Full Kaddish every night.
    }
    expect(getSiddurFlags(nightfall, loc, 'ashkenazi', 'mincha').motzaeiShabbat).toBe(false);
  },
);

it('Ashkenaz skips Viyehi Noam when Yom Tov falls in the coming week; Edot keeps it', () => {
  // Saturday nights, ~22:00 local in Jerusalem.
  for (const [ymd, expected] of [
    ['2027-04-17', false], // Pesach begins Thursday
    ['2027-06-05', false], // Shavuot on Friday
    ['2026-11-07', true],
  ] as const) {
    const at = new Date(ymd + 'T19:00:00Z');
    expect(resolve(at, 'maariv').find((r) => r.section.id === 'viyehiNoam')!.include).toBe(
      expected,
    );
    // Veyiten Lekha is said every Motza'ei Shabbat (Rema OC 295:1).
    expect(resolve(at, 'maariv').find((r) => r.section.id === 'veyitenLekha')!.include).toBe(true);
    // The Edot source gives no such instruction for its Saturday-night passages.
    const edot = resolve(at, 'maariv', jerusalem, 'edot').find((r) => r.section.id === 'amidah')!;
    expect(edot.segmentFilter!(58, '')).toBe(true);
  }
});

it('Mincha Avinu Malkeinu on a fast and during the Ten Days, but not Friday', () => {
  for (const [date, expected, kohanim] of [
    ['2026-12-20', true, true], // 10 Tevet, Sunday
    ['2025-01-10', false, true], // 10 Tevet, Friday
    ['2026-09-16', true, false], // Ten Days, Wednesday
    ['2026-11-03', false, false],
  ] as const) {
    const sections = resolve(new Date(date + 'T12:00:00Z'), 'mincha');
    expect(sections.find((r) => r.section.id === 'avinuMalkeinu')!.include).toBe(expected);
    expect(sections.find((r) => r.section.id === 'amidahBirkatKohanim')!.include).toBe(kohanim);
  }
});

it('Edot Mincha retains both closing Kaddishes when Tachanun is omitted', () => {
  const section = resolve(new Date('2025-01-10T12:00:00Z'), 'mincha', jerusalem, 'edot').find(
    (r) => r.section.id === 'vidui',
  )!;
  expect(section.include).toBe(true);
  expect(section.segmentFilter!(2, '')).toBe(false);
  for (const segment of [11, 12, 13, 14, 15, 18, 19, 20, 21, 22, 23, 24]) {
    expect(section.segmentFilter!(segment, '')).toBe(true);
  }
  expect(section.segmentFilter!(17, '')).toBe(false);
});

it('keeps the requested Ashkenaz sequence and Omer before Alenu in both nusachim', () => {
  const ids = (nusach: Nusach, service: ServiceId) =>
    siddurContent(nusach).services[service].map((s) => s.id);
  const mincha = ids('ashkenaz', 'mincha');
  expect(mincha.slice(0, 3)).toEqual(['ashrei', 'halfKaddish', 'amidah']);
  expect(mincha.slice(-5)).toEqual([
    'avinuMalkeinu',
    'tachanun',
    'kaddishShalem',
    'aleinu',
    'mournersKaddish',
  ]);
  const maariv = ids('ashkenaz', 'maariv');
  expect(maariv.slice(0, 3)).toEqual(['vehuRachum', 'barchu', 'shema']);
  expect(maariv.slice(-8)).toEqual([
    'kaddishShalem',
    'viyehiNoam',
    'veyitenLekha',
    'sefiratHaomer',
    'aleinu',
    'mournersKaddish',
    'ledavid',
    // Havdalah at home, after Maariv on Saturday night.
    'havdalah',
  ]);
  for (const nusach of ['ashkenaz', 'edot'] as const) {
    const order = ids(nusach, 'maariv');
    expect(order.indexOf('sefiratHaomer')).toBe(order.indexOf('aleinu') - 1);
  }
});
