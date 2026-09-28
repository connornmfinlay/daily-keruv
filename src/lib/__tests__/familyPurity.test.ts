import { HDate } from '@hebcal/core';

import type { Loc } from '../calendar';
import {
  addDays,
  classifyMoment,
  countDay,
  DEFAULT_CUSTOMS,
  defaultReminderRules,
  earliestHefsekDate,
  entryDates,
  fromHebrew,
  hebrewParts,
  instantOn,
  isIsoDate,
  mikvehNightDate,
  nightInfo,
  opaqueId,
  plannedReminders,
  resolveDayOne,
  privateReminders,
  restOnDay,
  sanitizeCustoms,
  shouldRelock,
  toHebrew,
  weekdayOf,
  type Entry,
  type FamilyPurityCustoms,
  type NightBoundary,
} from '../familyPurity';
import type { RestOpts } from '../shabbat';

const JERUSALEM: Loc = {
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  israel: true,
  name: 'Jerusalem',
};
const NYC: Loc = {
  latitude: 40.7128,
  longitude: -74.006,
  timeZone: 'America/New_York',
  israel: false,
  name: 'New York',
};
const REST: RestOpts = { candleLightingMinutes: 18, havdalahMinutes: 50 };
const TZEIT: NightBoundary = { kind: 'tzeit' };
const C = DEFAULT_CUSTOMS;

const at = (date: string, hhmm: string, loc: Loc) => instantOn(date, hhmm, loc)!;

function entry(over: Partial<Entry> & { dayOne: string }): Entry {
  return { id: 'e1', createdAt: '2026-10-01T00:00:00.000Z', customsSnapshot: C, ...over };
}

describe('civil date arithmetic', () => {
  it('validates ISO dates', () => {
    expect(isIsoDate('2028-02-29')).toBe(true);
    expect(isIsoDate('2029-02-29')).toBe(false);
    expect(isIsoDate('2026-13-01')).toBe(false);
    expect(isIsoDate('26-01-01')).toBe(false);
  });

  it('adds days across month, year and leap-day boundaries', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2028-02-29', 1)).toBe('2028-03-01');
    expect(addDays('2029-02-28', 1)).toBe('2029-03-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('counts days from the date entered, starting at 1', () => {
    expect(countDay('2026-10-05', '2026-10-05')).toBe(1);
    expect(countDay('2026-10-05', '2026-10-07')).toBe(3);
    expect(countDay('2028-02-27', '2028-03-01')).toBe(4);
  });
});

describe('mikvehNightDate (default count of 7)', () => {
  const cases: [string, string, string][] = [
    ['leap-day crossing', '2028-02-24', '2028-03-02'],
    ['the leap day itself', '2028-02-22', '2028-02-29'],
    ['non-leap February', '2029-02-21', '2029-02-28'],
    ['non-leap, into March', '2029-02-25', '2029-03-04'],
    ['year boundary', '2026-12-28', '2027-01-04'],
    ['US DST change (date arithmetic, not 7 x 24h)', '2026-10-28', '2026-11-04'],
  ];
  it.each(cases)('%s: %s -> %s', (_name, hefsek, expected) => {
    expect(mikvehNightDate(hefsek, C)).toBe(expected);
    expect(weekdayOf(expected)).toBe(weekdayOf(hefsek));
  });

  it('follows a leap Hebrew year (Adar I to Adar II)', () => {
    expect(weekdayOf('2027-03-05')).toBe(5);
    expect(mikvehNightDate('2027-03-05', C)).toBe('2027-03-12');
    expect(toHebrew('2027-03-05', 'en')).toBe('26 Adar I 5787');
    expect(toHebrew('2027-03-12', 'en')).toBe('3 Adar II 5787');
  });

  it('uses the count the user sets', () => {
    expect(mikvehNightDate('2026-10-05', { ...C, cleanDays: 6 })).toBe('2026-10-11');
    expect(mikvehNightDate('2026-10-05', { ...C, cleanDays: 8 })).toBe('2026-10-13');
  });
});

describe('earliestHefsekDate', () => {
  it('is day one plus the minimum days minus one', () => {
    expect(earliestHefsekDate('2026-10-05', C)).toBe('2026-10-09');
    expect(earliestHefsekDate('2026-10-05', { ...C, minNiddahDays: 4 })).toBe('2026-10-08');
    expect(earliestHefsekDate('2026-10-05', { ...C, minNiddahDays: 3 })).toBe('2026-10-07');
  });
});

describe('Hebrew and civil conversion', () => {
  it('round-trips through the Hebrew date', () => {
    const hd = new HDate(new Date(2026, 8, 12, 12));
    expect(fromHebrew(hd.getFullYear(), hd.getMonth(), hd.getDate())).toBe('2026-09-12');
    expect(toHebrew('2026-09-12', 'en')).toBe('1 Tishrei 5787');
    expect(toHebrew('2026-09-12', 'he')).toContain('תשרי');
  });

  it('gives the Hebrew year, month and day of a civil date', () => {
    expect(hebrewParts('2026-09-12')).toEqual({ year: 5787, month: 7, day: 1 });
    expect(fromHebrew(5787, 7, 1)).toBe('2026-09-12');
  });

  it('returns null for an impossible Hebrew date', () => {
    expect(fromHebrew(5787, 1, 40)).toBeNull();
  });
});

describe('classifyMoment', () => {
  const d = '2028-02-29';

  it('separates day, twilight and night around tzeit (Jerusalem)', () => {
    expect(classifyMoment(at(d, '12:00', JERUSALEM), JERUSALEM, TZEIT).kind).toBe('day');
    expect(classifyMoment(at(d, '17:30', JERUSALEM), JERUSALEM, TZEIT).kind).toBe('day');
    const twilight = classifyMoment(at(d, '17:37', JERUSALEM), JERUSALEM, TZEIT);
    expect(twilight.kind).toBe('twilight');
    expect(twilight.hebrewDayDate).toBeNull();
    expect(twilight.choices).toEqual([d, '2028-03-01']);
    expect(classifyMoment(at(d, '18:12', JERUSALEM), JERUSALEM, TZEIT).kind).toBe('twilight');
    const night = classifyMoment(at(d, '18:13', JERUSALEM), JERUSALEM, TZEIT);
    expect(night.kind).toBe('night');
    expect(night.hebrewDayDate).toBe('2028-03-01');
  });

  it('has no twilight when the day changes at sunset', () => {
    const b: NightBoundary = { kind: 'sunset' };
    expect(classifyMoment(at(d, '17:30', JERUSALEM), JERUSALEM, b).kind).toBe('day');
    expect(classifyMoment(at(d, '17:37', JERUSALEM), JERUSALEM, b).kind).toBe('night');
  });

  it('supports minutes after sunset', () => {
    const b: NightBoundary = { kind: 'minutesAfterSunset', minutes: 72 };
    expect(classifyMoment(at(d, '18:48', JERUSALEM), JERUSALEM, b).kind).toBe('twilight');
    expect(classifyMoment(at(d, '18:49', JERUSALEM), JERUSALEM, b).kind).toBe('night');
  });

  it('works in New York during daylight time', () => {
    const day = '2026-10-04';
    expect(classifyMoment(at(day, '19:14', NYC), NYC, TZEIT).kind).toBe('night');
    expect(classifyMoment(at(day, '18:00', NYC), NYC, TZEIT).kind).toBe('day');
  });

  it('a moment after nightfall moves day one to the next civil date', () => {
    const info = classifyMoment(at('2026-10-05', '19:30', NYC), NYC, TZEIT);
    expect(info.kind).toBe('night');
    expect(info.hebrewDayDate).toBe('2026-10-06');
    const dayOne = info.hebrewDayDate!;
    const earliest = earliestHefsekDate(dayOne, C);
    expect(earliest).toBe('2026-10-10');
    expect(restOnDay(earliest, NYC, REST)).toBe('shabbat');
  });

  it('a moment after midnight still belongs to the Hebrew day already under way', () => {
    expect(classifyMoment(at('2026-10-05', '01:30', NYC), NYC, TZEIT)).toMatchObject({
      kind: 'day',
      hebrewDayDate: '2026-10-05',
    });
  });
});

describe('resolveDayOne', () => {
  const twilight = classifyMoment(at('2028-02-29', '17:37', JERUSALEM), JERUSALEM, TZEIT);
  const night = classifyMoment(at('2028-02-29', '19:00', JERUSALEM), JERUSALEM, TZEIT);

  it('uses the typed date when no moment was converted', () => {
    expect(resolveDayOne({ date: '2028-02-29', moment: null, choice: null })).toBe('2028-02-29');
    expect(resolveDayOne({ date: null, moment: null, choice: null })).toBeNull();
  });

  it('uses the Hebrew day of a converted day or night moment', () => {
    expect(resolveDayOne({ date: '2028-02-29', moment: night, choice: null })).toBe('2028-03-01');
  });

  it('never sets day one in twilight until the user chooses one of the two days', () => {
    expect(resolveDayOne({ date: '2028-02-29', moment: twilight, choice: null })).toBeNull();
    expect(resolveDayOne({ date: '2028-02-29', moment: twilight, choice: '2030-01-01' })).toBeNull();
    expect(resolveDayOne({ date: '2028-02-29', moment: twilight, choice: '2028-02-29' })).toBe('2028-02-29');
    expect(resolveDayOne({ date: '2028-02-29', moment: twilight, choice: '2028-03-01' })).toBe('2028-03-01');
  });
});

describe('nightInfo', () => {
  it('reports the boundary time and no rest window on an ordinary night', () => {
    const info = nightInfo('2026-10-07', NYC, TZEIT, REST);
    expect(info.restKind).toBeNull();
    expect(info.special).toBeNull();
    expect(info.from).toBeInstanceOf(Date);
    expect(info.sunset!.getTime()).toBeLessThan(info.from!.getTime());
  });

  it('flags a Friday night as Shabbat (calendar fact only)', () => {
    expect(mikvehNightDate('2027-01-08', C)).toBe('2027-01-15');
    const info = nightInfo('2027-01-15', NYC, TZEIT, REST);
    expect(info.restKind).toBe('shabbat');
  });

  it('does not flag Saturday night, when Shabbat has ended', () => {
    expect(nightInfo('2027-01-16', NYC, TZEIT, REST).restKind).toBeNull();
  });

  it('flags the eve of Rosh Hashana on a Friday as both', () => {
    expect(mikvehNightDate('2026-09-04', C)).toBe('2026-09-11');
    expect(nightInfo('2026-09-11', NYC, TZEIT, REST).restKind).toBe('both');
  });

  it('flags Yom Kippur night', () => {
    expect(mikvehNightDate('2026-09-13', C)).toBe('2026-09-20');
    const info = nightInfo('2026-09-20', NYC, TZEIT, REST);
    expect(info.special).toBe('yomKippur');
    expect(info.restKind).toBe('yomtov');
  });

  it("flags Tisha B'Av night", () => {
    const g = new HDate(9, 'Av', 5787).greg();
    const nine = `${g.getFullYear()}-${String(g.getMonth() + 1).padStart(2, '0')}-${String(g.getDate()).padStart(2, '0')}`;
    const info = nightInfo(addDays(nine, -1), NYC, TZEIT, REST);
    expect(info.special).toBe('tishaBav');
  });

  it('uses the location for the second night of Yom Tov', () => {
    // Shavuot 5788: 6 Sivan is Wed 2028-05-31, and 7 Sivan is a second day of Yom Tov in the diaspora only.
    expect(nightInfo('2028-05-31', NYC, TZEIT, REST).restKind).toBe('yomtov');
    expect(nightInfo('2028-05-31', JERUSALEM, TZEIT, REST).restKind).toBeNull();
  });
});

describe('entryDates', () => {
  it('computes the mikveh night from the hefsek date and the customs snapshot', () => {
    const e = entry({ dayOne: '2026-10-05', hefsek: '2026-10-10', customsSnapshot: { ...C, cleanDays: 6 } });
    expect(entryDates(e)).toEqual({
      earliestHefsek: '2026-10-09',
      mikvehNight: '2026-10-16',
      mikvehSource: 'computed',
    });
  });

  it("prefers the rabbi's date when one is entered", () => {
    const e = entry({ dayOne: '2026-10-05', hefsek: '2026-10-10', mikveh: '2026-10-19' });
    expect(entryDates(e)).toMatchObject({ mikvehNight: '2026-10-19', mikvehSource: 'entered' });
  });

  it('has no mikveh night before a hefsek date is entered', () => {
    expect(entryDates(entry({ dayOne: '2026-10-05' })).mikvehNight).toBeNull();
  });
});

describe('sanitizeCustoms', () => {
  it('clamps and repairs stored values', () => {
    expect(sanitizeCustoms(undefined)).toEqual(C);
    expect(sanitizeCustoms({ minNiddahDays: 99, cleanDays: 0, hefsekMarginMinutes: 500 })).toMatchObject({
      minNiddahDays: 14,
      cleanDays: 1,
      hefsekMarginMinutes: 30,
    });
    expect(sanitizeCustoms({ nightBoundary: { kind: 'minutesAfterSunset', minutes: 999 } }).nightBoundary).toEqual({
      kind: 'minutesAfterSunset',
      minutes: 120,
    });
    expect(sanitizeCustoms({ nightBoundary: { kind: 'bogus' } }).nightBoundary).toEqual({ kind: 'tzeit' });
  });
});

describe('reminders', () => {
  const rules = defaultReminderRules().map((r) => ({ ...r, enabled: true }));
  const friday = entry({ dayOne: '2027-01-02', hefsek: '2027-01-08' }); // mikveh night: Fri 2027-01-15 (NYC)

  it('are off by default', () => {
    expect(defaultReminderRules().every((r) => !r.enabled)).toBe(true);
    expect(privateReminders(true, defaultReminderRules(), [friday], NYC, REST)).toEqual([]);
  });

  it('yield nothing when the feature is off, even with stale enabled rules', () => {
    expect(privateReminders(false, rules, [friday], NYC, REST)).toEqual([]);
    expect(
      plannedReminders(false, rules, [friday], null, at('2027-01-10', '08:00', NYC), 10, NYC, REST),
    ).toEqual([]);
  });

  it('drop a mikveh-night reminder inside the candle-lighting window, keep the earlier heads-up', () => {
    const custom = rules.map((r) =>
      r.kind === 'mikvehNight' ? { ...r, at: { type: 'clock' as const, hhmm: '18:00' } } : r,
    );
    const planned = plannedReminders(
      true,
      custom.filter((r) => r.kind !== 'earliestHefsek'),
      [friday],
      null,
      at('2027-01-10', '08:00', NYC),
      10,
      NYC,
      REST,
    );
    // Friday 18:00 is after candle lighting (about 16:35): dropped. The 14:00 heads-up stays.
    expect(planned).toHaveLength(1);
    expect(planned[0].kind).toBe('private');
    expect(planned[0].fireAt.getTime()).toBe(at('2027-01-15', '14:00', NYC).getTime());
  });

  it('fires the day-before reminder only for a mikveh night in a rest window', () => {
    const plain = entry({ dayOne: '2027-01-04', hefsek: '2027-01-10' }); // Mon 2027-01-17 evening
    expect(
      privateReminders(true, rules.filter((r) => r.kind === 'dayBeforeRest'), [plain], NYC, REST),
    ).toEqual([]);
  });

  it('drops reminders inside quiet hours', () => {
    const planned = plannedReminders(
      true,
      rules.filter((r) => r.kind === 'dayBeforeRest'),
      [friday],
      { start: '13:00', end: '15:00' },
      at('2027-01-10', '08:00', NYC),
      10,
      NYC,
      REST,
    );
    expect(planned).toEqual([]);
  });

  it('uses opaque ids that reveal nothing', () => {
    const [r] = privateReminders(true, rules.filter((x) => x.kind === 'mikvehNight'), [friday], NYC, REST);
    expect(r.id).toBe(opaqueId('mikvehNight'));
    expect(r.id).not.toMatch(/mikveh|hefsek/i);
  });

  it('skip the earliest-day reminder once a hefsek date is entered', () => {
    const first = rules.filter((r) => r.kind === 'earliestHefsek');
    expect(privateReminders(true, first, [friday], NYC, REST)).toEqual([]);
    expect(privateReminders(true, first, [entry({ dayOne: '2027-01-02' })], NYC, REST)).toHaveLength(1);
  });
});

describe('shouldRelock', () => {
  it('re-locks after more than a minute in the background', () => {
    expect(shouldRelock(null, 10_000)).toBe(false);
    expect(shouldRelock(0, 59_000)).toBe(false);
    expect(shouldRelock(0, 61_000)).toBe(true);
  });
});

it('keeps the customs type free of any hefsek-day option', () => {
  const keys = Object.keys(DEFAULT_CUSTOMS as FamilyPurityCustoms).sort();
  expect(keys).toEqual(['cleanDays', 'hefsekMarginMinutes', 'minNiddahDays', 'nightBoundary']);
});
