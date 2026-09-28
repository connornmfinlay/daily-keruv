import { HebrewCalendar } from '@hebcal/core';

import holidaysJson from '../content/holidays.json';
import {
  getHoliday,
  getHolidays,
  HOLIDAY_LISTS,
  holidayIdFor,
  holidayHebrewDate,
  isKnownEvent,
  upcomingHolidays,
  type Holiday,
  type HolidayItem,
} from '../lib/holidays';

const holidays = holidaysJson as Holiday[];
const HEBREW = /[֐-׿]/;
const REQUIRED_IDS = [
  'rosh-hashana',
  'tzom-gedalia',
  'yom-kippur',
  'sukkot',
  'chanukah',
  'asara-btevet',
  'tu-bishvat',
  'taanit-esther',
  'purim',
  'pesach',
  'lag-baomer',
  'shavuot',
  'shiva-asar-btammuz',
  'tisha-bav',
  'rosh-chodesh',
];

function allItems(h: Holiday): HolidayItem[] {
  return [...HOLIDAY_LISTS.flatMap((l) => h[l]), ...(h.siddur ?? [])];
}

describe('holidays content', () => {
  it('has every required holiday, with unique ids', () => {
    const ids = holidays.map((h) => h.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual([...REQUIRED_IDS].sort());
  });

  it('has English and Hebrew text everywhere', () => {
    for (const h of holidays) {
      for (const text of [h.titleEn, h.blurbEn]) expect(text.trim()).not.toBe('');
      for (const text of [h.titleHe, h.blurbHe]) expect(text).toMatch(HEBREW);
      for (const item of allItems(h)) {
        expect(item.en.trim()).not.toBe('');
        expect(item.he).toMatch(HEBREW);
      }
      expect(h.prep.length + h.observe.length + h.avoid.length).toBeGreaterThan(2);
    }
  });

  it('uses only known tradition tags and sensible lead times', () => {
    for (const h of holidays) {
      for (const item of HOLIDAY_LISTS.flatMap((l) => h[l])) {
        if (item.tradition) expect(['ashkenazi', 'sephardi']).toContain(item.tradition);
        if (item.leadDays !== undefined) expect(item.leadDays).toBeGreaterThan(0);
      }
      for (const item of h.avoid) expect(item.leadDays).toBeUndefined();
    }
  });

  it('lists the five afflictions for Yom Kippur and Tisha B\'Av', () => {
    const yk = getHoliday('yom-kippur', 'ashkenazi');
    const text = yk!.avoid.map((i) => i.en).join(' ');
    expect(text).toMatch(/leather shoes/);
    expect(text).toMatch(/washing/);
    expect(text).toMatch(/anointing/);
    expect(text).toMatch(/marital relations/);
    expect(yk!.observe.concat(yk!.avoid).some((i) => /rabbi/i.test(i.en))).toBe(true);
    const av = getHoliday('tisha-bav', 'ashkenazi')!;
    expect(av.avoid[0].en).toMatch(/leather shoes/);
  });

  it('covers the Sukkot and Yom Kippur examples from the brief', () => {
    const sukkot = getHoliday('sukkot', 'ashkenazi')!;
    const prep = sukkot.prep.map((i) => i.en).join(' ');
    expect(prep).toMatch(/sukkah/i);
    expect(prep).toMatch(/lulav/);
    expect(prep).toMatch(/etrog/);
    expect(prep).toMatch(/hadassim/);
    expect(prep).toMatch(/aravot/);
    expect(prep).toMatch(/rabbi/);
    expect(sukkot.prep.some((i) => (i.leadDays ?? 0) >= 21)).toBe(true);
    const yk = getHoliday('yom-kippur', 'ashkenazi')!;
    expect(yk.prep.map((i) => i.en).join(' ')).toMatch(/seudah mafseket/);
  });

  it('filters tradition-tagged items by tradition', () => {
    const ash = getHoliday('pesach', 'ashkenazi')!;
    const sep = getHoliday('pesach', 'sephardi')!;
    expect(ash.avoid.some((i) => i.tradition === 'ashkenazi')).toBe(true);
    expect(ash.avoid.some((i) => i.tradition === 'sephardi')).toBe(false);
    expect(sep.avoid.some((i) => i.tradition === 'sephardi')).toBe(true);
    expect(sep.avoid.some((i) => i.tradition === 'ashkenazi')).toBe(false);
    expect(getHolidays('sephardi')).toHaveLength(holidays.length);
    expect(getHoliday('nope', 'ashkenazi')).toBeNull();
  });
});

describe('hebcal event mapping', () => {
  // Three Hebrew years, in and outside Israel (one is a leap year).
  const yearsToCheck = [5787, 5788, 5789];

  it('maps or deliberately skips every event hebcal produces', () => {
    const unknown = new Set<string>();
    const ids = new Set<string>();
    for (const il of [false, true]) {
      for (const year of yearsToCheck) {
        const events = HebrewCalendar.calendar({
          year,
          isHebrewYear: true,
          il,
          noMinorFast: false,
          noModern: true,
          noSpecialShabbat: true,
          noRoshChodesh: false,
          sedrot: false,
          omer: false,
        });
        for (const e of events) {
          const desc = e.getDesc();
          if (!isKnownEvent(desc)) unknown.add(desc);
          const id = holidayIdFor(desc);
          if (id) ids.add(id);
        }
      }
    }
    expect([...unknown]).toEqual([]);
    expect([...ids].sort()).toEqual([...REQUIRED_IDS].sort());
  });

  it('maps representative event names', () => {
    expect(holidayIdFor('Rosh Hashana 5787')).toBe('rosh-hashana');
    expect(holidayIdFor('Rosh Hashana II')).toBe('rosh-hashana');
    expect(holidayIdFor("Sukkot VII (Hoshana Raba)")).toBe('sukkot');
    expect(holidayIdFor('Shmini Atzeret')).toBe('sukkot');
    expect(holidayIdFor('Simchat Torah')).toBe('sukkot');
    expect(holidayIdFor('Chanukah: 3 Candles')).toBe('chanukah');
    expect(holidayIdFor('Rosh Chodesh Adar II')).toBe('rosh-chodesh');
    expect(holidayIdFor('Erev Pesach')).toBeNull();
    expect(holidayIdFor('Pesach Sheni')).toBeNull();
    expect(holidayIdFor('Purim Katan')).toBeNull();
  });
});

describe('upcomingHolidays', () => {
  // Tuesday 22 Sept 2026, 10:00 in Jerusalem: Sukkot begins on Saturday 26th.
  const NOW = new Date('2026-09-22T07:00:00Z');
  const list = upcomingHolidays(NOW, 'Asia/Jerusalem', true);
  const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];

  it('lists each holiday once, in calendar order, soonest first', () => {
    const ids = list.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (let i = 1; i < list.length; i++) {
      expect(list[i].start.getTime()).toBeGreaterThanOrEqual(list[i - 1].start.getTime());
    }
    expect([...ids].sort()).toEqual([...REQUIRED_IDS].sort());
    expect(ids[0]).toBe('sukkot');
    expect(ids.slice(0, 3)).toEqual(['sukkot', 'rosh-chodesh', 'chanukah']);
  });

  it('counts the days until the next holiday and gives its start day', () => {
    expect(list[0].daysUntil).toBe(4);
    expect(list[0].inProgress).toBe(false);
    expect(ymd(list[0].start)).toEqual([2026, 9, 26]);
    // Israel: Sukkot runs through Shemini Atzeret and Simchat Torah on 3 Oct.
    expect(ymd(list[0].end)).toEqual([2026, 10, 3]);
  });

  it('treats a holiday that is under way as current, with 0 days to go', () => {
    const during = upcomingHolidays(new Date('2026-09-28T07:00:00Z'), 'Asia/Jerusalem', true);
    expect(during[0].id).toBe('sukkot');
    expect(during[0].inProgress).toBe(true);
    expect(during[0].daysUntil).toBe(0);
  });

  it('drops a holiday the day after it ends', () => {
    const after = upcomingHolidays(new Date('2026-10-04T07:00:00Z'), 'Asia/Jerusalem', true);
    expect(after.find((o) => o.id === 'sukkot')!.start.getFullYear()).toBe(2027);
  });

  it('has Yom Tov longer outside Israel', () => {
    const diaspora = upcomingHolidays(NOW, 'America/New_York', false);
    expect(ymd(diaspora[0].end)).toEqual([2026, 10, 4]);
  });

  it('starts Purim on 14 Adar and Pesach on 15 Nisan', () => {
    const l = upcomingHolidays(new Date('2027-02-25T12:00:00Z'), 'Asia/Jerusalem', true);
    expect(ymd(l.find((o) => o.id === 'purim')!.start)).toEqual([2027, 3, 23]);
    expect(ymd(l.find((o) => o.id === 'pesach')!.start)).toEqual([2027, 4, 22]);
  });

  it('gives the Hebrew date of the start in both languages', () => {
    expect(holidayHebrewDate(list[0], 'en')).toBe('15 Tishrei 5787');
    expect(holidayHebrewDate(list[0], 'he')).toMatch(/תשרי/);
  });
});
