import { months } from '@hebcal/core';

import type { Loc } from '../calendar';
import { getRestWindows } from '../shabbat';
import {
  hebrewFromCivil,
  homeLines,
  isValidHebrewDate,
  monthsOfYear,
  nextOccurrence,
  occurrenceInYear,
  personalCalendarHook,
  planPersonalReminders,
  type PersonalDate,
} from '../personalDates';

const JERUSALEM: Loc = {
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
  name: 'Jerusalem',
};
const OPTS = { candleLightingMinutes: 18, havdalahMinutes: 0 };
const MIN = 60 * 1000;
const NAME = { nameFor: (e: PersonalDate) => e.name };

const entry = (kind: PersonalDate['kind'], year: number, month: number, day: number, id = 'a'): PersonalDate => ({
  id,
  name: 'Sarah',
  kind,
  hebrew: { year, month, day },
});

const civil = (hd: { greg(): Date } | undefined) => {
  if (!hd) return undefined;
  const g = hd.greg();
  return `${g.getFullYear()}-${String(g.getMonth() + 1).padStart(2, '0')}-${String(g.getDate()).padStart(2, '0')}`;
};
const describe_ = (hd: { getDate(): number; getMonthName(): string; getFullYear(): number } | undefined) =>
  hd && `${hd.getDate()} ${hd.getMonthName()} ${hd.getFullYear()}`;

describe('hebrewFromCivil', () => {
  it('converts a civil date', () => {
    // 2020-03-26 was 1 Nisan 5780.
    expect(hebrewFromCivil('2020-03-26')).toEqual({ year: 5780, month: months.NISAN, day: 1 });
  });
  it('an event after nightfall is the next Hebrew day', () => {
    expect(hebrewFromCivil('2020-03-25', true)).toEqual({ year: 5780, month: months.NISAN, day: 1 });
  });
  it('rejects impossible dates', () => {
    expect(hebrewFromCivil('2021-02-30')).toBeNull();
    expect(hebrewFromCivil('nope')).toBeNull();
  });
});

describe('isValidHebrewDate / monthsOfYear', () => {
  it('knows month lengths and leap months', () => {
    expect(isValidHebrewDate({ year: 5780, month: months.CHESHVAN, day: 30 })).toBe(true);
    expect(isValidHebrewDate({ year: 5781, month: months.CHESHVAN, day: 30 })).toBe(false);
    expect(isValidHebrewDate({ year: 5780, month: months.ADAR_II, day: 1 })).toBe(false);
    expect(monthsOfYear(5779)).toHaveLength(13);
    expect(monthsOfYear(5780)).toHaveLength(12);
    expect(monthsOfYear(5779).find((m) => m.month === months.ADAR_II)?.en).toBe('Adar II');
    expect(monthsOfYear(5780).find((m) => m.month === months.NISAN)?.he).toBe('ניסן');
  });
});

describe('edge cases (Calendrical Calculations, pp. 111-113)', () => {
  it('birthday on 30 Cheshvan moves to 1 Kislev when Cheshvan has 29 days', () => {
    const e = entry('birthday', 5780, months.CHESHVAN, 30);
    expect(describe_(occurrenceInYear(e, 5781))).toBe('1 Kislev 5781');
    expect(describe_(occurrenceInYear(e, 5783))).toBe('30 Cheshvan 5783');
  });

  it('birthday on 30 Kislev moves to 1 Tevet when Kislev has 29 days', () => {
    const e = entry('birthday', 5780, months.KISLEV, 30);
    expect(describe_(occurrenceInYear(e, 5781))).toBe('1 Tevet 5781');
    expect(describe_(occurrenceInYear(e, 5782))).toBe('30 Kislev 5782');
  });

  it('yahrzeit on 30 Cheshvan / 30 Kislev falls on the 29th in short years', () => {
    expect(describe_(occurrenceInYear(entry('yahrzeit', 5780, months.CHESHVAN, 30), 5781))).toBe('29 Cheshvan 5781');
    expect(describe_(occurrenceInYear(entry('yahrzeit', 5780, months.KISLEV, 30), 5781))).toBe('29 Kislev 5781');
    expect(describe_(occurrenceInYear(entry('yahrzeit', 5780, months.CHESHVAN, 30), 5783))).toBe('30 Cheshvan 5783');
  });

  it('a yahrzeit starts the year after the death, never in the original year', () => {
    const e = entry('yahrzeit', 5780, months.SHVAT, 10);
    expect(occurrenceInYear(e, 5780)).toBeUndefined();
    expect(describe_(occurrenceInYear(e, 5781))).toBe('10 Sh\'vat 5781');
  });

  it('born in Adar of an ordinary year: birthday in Adar II of a leap year', () => {
    const e = entry('birthday', 5780, months.ADAR_I, 10); // Adar 5780 (ordinary)
    expect(describe_(occurrenceInYear(e, 5782))).toBe('10 Adar II 5782');
    expect(describe_(occurrenceInYear(e, 5783))).toBe('10 Adar 5783');
  });

  it('born in Adar I of a leap year: Adar I in leap years, Adar in ordinary years', () => {
    const e = entry('birthday', 5779, months.ADAR_I, 10);
    expect(describe_(occurrenceInYear(e, 5782))).toBe('10 Adar I 5782');
    expect(describe_(occurrenceInYear(e, 5783))).toBe('10 Adar 5783');
  });

  it('born on 30 Adar I: 1 Nisan in an ordinary year', () => {
    const e = entry('birthday', 5779, months.ADAR_I, 30);
    expect(describe_(occurrenceInYear(e, 5780))).toBe('1 Nisan 5780');
    expect(describe_(occurrenceInYear(e, 5782))).toBe('30 Adar I 5782');
  });

  it('born in Adar II: the last month of any year', () => {
    const e = entry('birthday', 5779, months.ADAR_II, 15);
    expect(describe_(occurrenceInYear(e, 5780))).toBe('15 Adar 5780');
    expect(describe_(occurrenceInYear(e, 5782))).toBe('15 Adar II 5782');
  });

  it('yahrzeit of 30 Adar I is 30 Shvat in an ordinary year', () => {
    const e = entry('yahrzeit', 5779, months.ADAR_I, 30);
    expect(describe_(occurrenceInYear(e, 5780))).toBe('30 Sh\'vat 5780');
    expect(describe_(occurrenceInYear(e, 5782))).toBe('30 Adar I 5782');
  });

  it('yahrzeit in Adar II is in the last month of the year', () => {
    const e = entry('yahrzeit', 5779, months.ADAR_II, 14);
    expect(describe_(occurrenceInYear(e, 5780))).toBe('14 Adar 5780');
    expect(describe_(occurrenceInYear(e, 5782))).toBe('14 Adar II 5782');
  });

  it('yahrzeit in ordinary Adar, remembered in a leap year: Adar II (Rema) or Adar I (book)', () => {
    const e = entry('yahrzeit', 5780, months.ADAR_I, 10);
    expect(describe_(occurrenceInYear(e, 5782))).toBe('10 Adar II 5782');
    expect(describe_(occurrenceInYear(e, 5782, { adarRule: 'adarI' }))).toBe('10 Adar I 5782');
    expect(describe_(occurrenceInYear(e, 5781))).toBe('10 Adar 5781');
  });
});

describe('nextOccurrence', () => {
  it('finds the next civil date, on the day itself included', () => {
    const e = entry('birthday', 5780, months.NISAN, 1);
    // 1 Nisan 5781 = 2021-03-14
    expect(nextOccurrence(e, { y: 2021, m: 3, d: 14 })?.day).toEqual({ y: 2021, m: 3, d: 14 });
    const later = nextOccurrence(e, { y: 2021, m: 3, d: 15 });
    expect(later?.hebrew.en).toBe('1 Nisan 5782');
    expect(later?.years).toBe(2);
  });
  it('is null for an invalid stored date', () => {
    expect(nextOccurrence(entry('birthday', 5781, months.CHESHVAN, 30), { y: 2021, m: 1, d: 1 })).toBeNull();
  });
});

describe('calendar hook and home lines', () => {
  const y = entry('yahrzeit', 5780, months.SHVAT, 10, 'y1'); // 10 Shvat 5781 = 2021-01-23
  it('lists saved dates as personal events', () => {
    const hook = personalCalendarHook([y]);
    expect(hook('2021-01-23')).toEqual([
      expect.objectContaining({ type: 'personal', key: 'personal:y1', en: 'Yahrzeit: Sarah' }),
    ]);
    expect(hook('2021-01-24')).toEqual([]);
    expect(personalCalendarHook([])('2021-01-23')).toEqual([]);
  });
  it('says "tonight" the evening before a yahrzeit and "today" on the day', () => {
    expect(homeLines([y], { y: 2021, m: 1, d: 22 })).toEqual([
      { id: 'y1', kind: 'yahrzeit', name: 'Sarah', when: 'tonight' },
    ]);
    expect(homeLines([y], { y: 2021, m: 1, d: 23 })[0].when).toBe('today');
    expect(homeLines([y], { y: 2021, m: 1, d: 24 })).toEqual([]);
  });
  it('a birthday shows only on the day', () => {
    const b = entry('birthday', 5780, months.SHVAT, 10, 'b1');
    expect(homeLines([b], { y: 2021, m: 1, d: 22 })).toEqual([]);
    expect(homeLines([b], { y: 2021, m: 1, d: 23 })).toHaveLength(1);
  });
});

describe('planPersonalReminders', () => {
  const clock = (d: Date) =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: JERUSALEM.timeZone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(d);

  it('fires the evening before a yahrzeit, before sunset', () => {
    // 10 Shvat 5781 = Sat 2021-01-23, so the evening before is Fri 22nd: window opens first.
    const y = entry('yahrzeit', 5780, months.SHVAT, 10);
    const from = new Date('2021-01-20T00:00:00Z');
    const plan = planPersonalReminders([y], from, 7, JERUSALEM, OPTS, NAME);
    expect(plan).toHaveLength(1);
    const [w] = getRestWindows(from, new Date(from.getTime() + 7 * 86400000), JERUSALEM, OPTS);
    // The evening is Erev Shabbat: it fires before candle lighting, not after.
    expect(plan[0].fireAt.getTime()).toBeLessThanOrEqual(w.start.getTime() - 30 * MIN);
    expect(plan[0].titleKey).toBe('personalDates.notify.yahrzeit');
    expect(plan[0].params).toEqual({ name: 'Sarah' });
  });

  it('a weekday yahrzeit fires 30 minutes before sunset the evening before', () => {
    // 15 Shvat 5781 (Tu B'Shvat) = Thu 2021-01-28; the evening before is Wed 27th.
    const y = entry('yahrzeit', 5780, months.SHVAT, 15);
    const plan = planPersonalReminders([y], new Date('2021-01-25T00:00:00Z'), 7, JERUSALEM, OPTS, NAME);
    expect(plan).toHaveLength(1);
    expect(clock(plan[0].fireAt)).toMatch(/^Wed /);
    expect(clock(plan[0].fireAt)).toMatch(/16:\d\d$/); // sunset about 16:55 in Jerusalem in January
  });

  it('a yahrzeit that begins when Shabbat ends fires at havdalah', () => {
    // 11 Shvat 5781 = Sun 2021-01-24: the evening before is Saturday, i.e. Shabbat itself.
    const y = entry('yahrzeit', 5780, months.SHVAT, 11);
    const from = new Date('2021-01-21T00:00:00Z');
    const plan = planPersonalReminders([y], from, 7, JERUSALEM, OPTS, NAME);
    const windows = getRestWindows(from, new Date(from.getTime() + 7 * 86400000), JERUSALEM, OPTS);
    expect(plan).toHaveLength(1);
    expect(plan[0].fireAt.getTime()).toBe(windows[0].end.getTime());
  });

  it('a birthday fires at 08:00 on the day', () => {
    // 15 Shvat 5781 = Thu 2021-01-28.
    const b = entry('birthday', 5780, months.SHVAT, 15);
    const plan = planPersonalReminders([b], new Date('2021-01-25T00:00:00Z'), 7, JERUSALEM, OPTS, NAME);
    expect(plan.map((p) => clock(p.fireAt))).toEqual(['Thu 08:00']);
    expect(plan[0].titleKey).toBe('personalDates.notify.birthday');
  });

  it('a birthday on Shabbat moves to before candle lighting on Friday', () => {
    const b = entry('birthday', 5780, months.SHVAT, 10); // Sat 2021-01-23
    const from = new Date('2021-01-20T00:00:00Z');
    const plan = planPersonalReminders([b], from, 7, JERUSALEM, OPTS, NAME);
    const [w] = getRestWindows(from, new Date(from.getTime() + 7 * 86400000), JERUSALEM, OPTS);
    expect(plan).toHaveLength(1);
    expect(plan[0].fireAt.getTime()).toBe(w.start.getTime() - 30 * MIN);
    expect(plan[0].titleKey).toBe('personalDates.notify.birthdayTomorrow');
  });

  it('honours quiet hours and hides names through nameFor', () => {
    const b = entry('birthday', 5780, months.SHVAT, 15);
    const from = new Date('2021-01-25T00:00:00Z');
    const quiet = planPersonalReminders([b], from, 7, JERUSALEM, OPTS, {
      ...NAME,
      quietHours: { start: '07:00', end: '09:00' },
    });
    expect(quiet).toEqual([]);
    const generic = planPersonalReminders([b], from, 7, JERUSALEM, OPTS, { nameFor: () => 'someone dear' });
    expect(generic[0].params).toEqual({ name: 'someone dear' });
  });

  it('plans nothing without entries or days', () => {
    expect(planPersonalReminders([], new Date(), 7, JERUSALEM, OPTS, NAME)).toEqual([]);
    expect(planPersonalReminders([entry('birthday', 5780, 1, 1)], new Date(), 0, JERUSALEM, OPTS, NAME)).toEqual([]);
  });
});
