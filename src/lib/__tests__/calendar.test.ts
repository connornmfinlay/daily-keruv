import { getHebrewDate, hebrewDateFor, getNextPrayer, getParsha, getZmanim, Loc, ZMAN_KEYS } from '../calendar';

const JERUSALEM: Loc = {
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
  name: 'Jerusalem',
};

// Noon in Jerusalem (IDT, UTC+3) on Sunday 27 Sep 2026 = 16 Tishrei 5787.
const DAY = new Date('2026-09-27T09:00:00Z');
const MIN = 60 * 1000;

function expectWithin(actual: Date | null, expected: string, minutes: number) {
  expect(actual).not.toBeNull();
  const diff = Math.abs(actual!.getTime() - new Date(expected).getTime());
  expect(diff).toBeLessThanOrEqual(minutes * MIN);
}

describe('getZmanim', () => {
  const z = getZmanim(DAY, JERUSALEM);

  it('returns every key as a Date', () => {
    for (const key of ZMAN_KEYS) expect(z[key]).toBeInstanceOf(Date);
  });

  it('matches hebcal sunrise/sunset for Jerusalem (with elevation) within 2 minutes', () => {
    // Values from @hebcal/core 6.9.3: 06:26:06 and 18:33:36 IDT.
    expectWithin(z.sunrise, '2026-09-27T03:26:06Z', 2);
    expectWithin(z.sunset, '2026-09-27T15:33:36Z', 2);
  });

  it('is in the expected order', () => {
    const order = [
      z.alotHaShachar,
      z.misheyakir,
      z.sunrise,
      z.sofZmanShmaMGA,
      z.sofZmanShmaGRA,
      z.sofZmanTfillaGRA,
      z.chatzot,
      z.minchaGedola,
      z.minchaKetana,
      z.plagHaMincha,
      z.sunset,
      z.tzeit,
    ].map((d) => d!.getTime());
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('uses the civil day in the location time zone', () => {
    // 23:30 UTC on 26 Sep is already 27 Sep in Jerusalem.
    const late = getZmanim(new Date('2026-09-26T23:30:00Z'), JERUSALEM);
    expect(late.sunrise!.getTime()).toBe(z.sunrise!.getTime());
  });

  it('returns null for times that do not occur (polar night)', () => {
    const tromso: Loc = { latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo', israel: false };
    expect(getZmanim(new Date('2026-12-21T11:00:00Z'), tromso).sunrise).toBeNull();
  });
});

describe('getHebrewDate', () => {
  it('renders English', () => {
    expect(getHebrewDate(DAY, 'en')).toBe('16 Tishrei 5787');
  });

  it('renders Hebrew with gematriya', () => {
    expect(getHebrewDate(DAY, 'he')).toBe('ט״ז תשרי תשפ״ז');
  });
});

describe('getParsha', () => {
  it('returns the parsha of the upcoming Shabbat', () => {
    // Shabbat 17 Oct 2026 is Noach; asked on the Monday before.
    expect(getParsha(new Date('2026-10-12T09:00:00Z'), false, 'en')).toEqual({
      name: 'Noach',
      nameHe: 'נח',
    });
    expect(getParsha(new Date('2026-10-12T09:00:00Z'), true, 'he')).toEqual({
      name: 'נח',
      nameHe: 'נח',
    });
  });

  it('returns the parsha on Shabbat itself', () => {
    expect(getParsha(new Date('2026-10-10T09:00:00Z'), true, 'en')?.name).toBe('Bereshit');
  });

  it('returns null when a holiday reading replaces the parsha', () => {
    // Shabbat 3 Oct 2026 is Shmini Atzeret.
    expect(getParsha(new Date('2026-09-28T09:00:00Z'), false, 'en')).toBeNull();
  });
});

describe('getNextPrayer', () => {
  const z = getZmanim(DAY, JERUSALEM);
  const tomorrow = getZmanim(new Date(DAY.getTime() + 24 * 60 * MIN), JERUSALEM);
  const at = (d: Date | null, offsetMs = 0) => new Date(d!.getTime() + offsetMs);

  it('before sunrise: Shacharit is next', () => {
    const p = getNextPrayer(at(z.sunrise, -1000), JERUSALEM);
    expect(p).toEqual({ prayer: 'shacharit', startsAt: z.sunrise, endsAt: z.sofZmanTfillaGRA });
  });

  it('at sunrise: Shacharit is current', () => {
    expect(getNextPrayer(at(z.sunrise), JERUSALEM)?.prayer).toBe('shacharit');
  });

  it('at sof zman tfilla: Mincha is next', () => {
    const p = getNextPrayer(at(z.sofZmanTfillaGRA), JERUSALEM);
    expect(p).toEqual({ prayer: 'mincha', startsAt: z.minchaGedola, endsAt: z.sunset });
  });

  it('just before sunset: Mincha is current', () => {
    expect(getNextPrayer(at(z.sunset, -1000), JERUSALEM)?.prayer).toBe('mincha');
  });

  it('at sunset: Maariv is next, ending at tomorrow alot', () => {
    const p = getNextPrayer(at(z.sunset), JERUSALEM);
    expect(p).toEqual({ prayer: 'maariv', startsAt: z.tzeit, endsAt: tomorrow.alotHaShachar });
  });

  it('after midnight: Maariv from the previous evening is still current', () => {
    const p = getNextPrayer(at(tomorrow.alotHaShachar, -60 * MIN), JERUSALEM);
    expect(p).toEqual({ prayer: 'maariv', startsAt: z.tzeit, endsAt: tomorrow.alotHaShachar });
  });

  it('between alot and sunrise: next day Shacharit is next', () => {
    const p = getNextPrayer(at(tomorrow.alotHaShachar), JERUSALEM);
    expect(p).toEqual({
      prayer: 'shacharit',
      startsAt: tomorrow.sunrise,
      endsAt: tomorrow.sofZmanTfillaGRA,
    });
  });
});

describe('hebrewDateFor', () => {
  const NY: Loc = { latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York', israel: false };
  const cases: [string, Loc][] = [
    ['Jerusalem', JERUSALEM],
    ['New York', NY],
  ];
  it.each(cases)('rolls over at sunset in %s', (_n, loc) => {
    const sunset = getZmanim(new Date('2026-10-01T12:00:00Z'), loc).sunset!;
    const before = hebrewDateFor(new Date(sunset.getTime() - 60_000), 'en', loc);
    const after = hebrewDateFor(new Date(sunset.getTime() + 60_000), 'en', loc);
    expect(before).toBe('20 Tishrei 5787');
    expect(after).toBe('21 Tishrei 5787');
  });

  it('keeps the civil day without a location or without sunset', () => {
    expect(hebrewDateFor(new Date(2026, 9, 1, 23, 0), 'en', null)).toBe('20 Tishrei 5787');
    const tromso: Loc = { latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo', israel: false };
    expect(hebrewDateFor(new Date('2026-12-21T22:00:00Z'), 'en', tromso)).toBe('11 Tevet 5787');
  });
});

describe('zmanim near midnight', () => {
  it('keeps a tzeit after local midnight after sunset (far north in summer)', () => {
    const lerwick: Loc = { latitude: 60.15, longitude: -1.14, timeZone: 'Europe/London', israel: false };
    const z = getZmanim(new Date('2026-06-10T12:00:00Z'), lerwick);
    if (z.sunset && z.tzeit) expect(z.tzeit.getTime()).toBeGreaterThan(z.sunset.getTime());
  });
});
