import type { Loc } from '../calendar';
import {
  agenda,
  currentCalendarDay,
  monthContaining,
  monthGrid,
  shiftMonth,
  type CalendarDay,
  type CalendarOpts,
} from '../jewishCalendar';
import { civilDay } from '../time';

const jerusalem: Loc = {
  latitude: 31.778,
  longitude: 35.235,
  elevation: 754,
  timeZone: 'Asia/Jerusalem',
  israel: true,
  name: 'Jerusalem',
};
const newYork: Loc = {
  latitude: 40.7128,
  longitude: -74.006,
  timeZone: 'America/New_York',
  israel: false,
  name: 'New York',
};

const opts = (loc: Loc, extra: Partial<CalendarOpts> = {}): CalendarOpts => ({
  loc,
  candleLightingMinutes: 18,
  havdalahMinutes: 0,
  ...extra,
});

function find(days: CalendarDay[][], date: string): CalendarDay {
  const day = days.flat().find((d) => d.date === date);
  if (!day) throw new Error(`no ${date} in grid`);
  return day;
}

const types = (d: CalendarDay) => d.events.map((e) => e.type);
const titles = (d: CalendarDay) => d.events.map((e) => e.en);

describe('monthGrid (civil)', () => {
  const grid = monthGrid(2026, 9, opts(jerusalem));

  it('lays out whole weeks starting on Sunday, padded with the neighbouring days', () => {
    expect(grid.weeks).toHaveLength(5);
    expect(grid.weeks.every((w) => w.length === 7)).toBe(true);
    expect(grid.weeks[0][0].date).toBe('2026-08-30');
    expect(grid.weeks.flat().map((d) => d.weekday).slice(0, 7)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(grid.weeks[4][6].date).toBe('2026-10-03');
    expect(grid.weeks.flat().filter((d) => d.inMonth)).toHaveLength(30);
    expect(find(grid.weeks, '2026-08-31').inMonth).toBe(false);
    expect(grid.title.en).toBe('September 2026');
  });

  it('shows the Hebrew date next to each civil date in English and Hebrew', () => {
    const rh = find(grid.weeks, '2026-09-12');
    expect(rh.hebrew.en).toBe('1 Tishrei 5787');
    expect(rh.hebrew.he).toBe('א׳ תשרי תשפ״ז');
    expect(rh.hebrew.monthNameHe).toBe('תשרי');
    expect(find(grid.weeks, '2026-09-26').hebrew.dayHe).toBe('ט״ו');
  });

  it('marks Rosh Hashana (which is also Shabbat), Tzom Gedalia, Yom Kippur and Sukkot 5787', () => {
    const rh = find(grid.weeks, '2026-09-12');
    expect(types(rh)).toEqual(['yomtov', 'shabbat']);
    expect(rh.events[0].holidayId).toBe('rosh-hashana');
    // Shabbat with a holiday reading has no parsha.
    expect(rh.events[1].parsha).toBeNull();

    const gedalia = find(grid.weeks, '2026-09-14');
    expect(types(gedalia)).toEqual(['fast']);
    expect(gedalia.events[0].fast?.kind).toBe('minor');
    expect(gedalia.events[0].holidayId).toBe('tzom-gedalia');
    expect(gedalia.events[0].he).toBe('צום גדליה');

    const kippur = find(grid.weeks, '2026-09-21');
    expect(kippur.events[0]).toMatchObject({ type: 'fast', holidayId: 'yom-kippur' });
    expect(kippur.events[0].fast?.kind).toBe('major');

    const sukkot = find(grid.weeks, '2026-09-26');
    expect(types(sukkot)).toEqual(['yomtov', 'shabbat']);
    expect(sukkot.events[0]).toMatchObject({ en: 'Sukkot I', holidayId: 'sukkot' });
    expect(find(grid.weeks, '2026-09-27').events[0].type).toBe('cholhamoed');
  });

  it('gives a regular Shabbat its parsha, in English and Hebrew', () => {
    const shabbat = find(grid.weeks, '2026-09-19');
    expect(shabbat.events).toHaveLength(1);
    expect(shabbat.events[0]).toMatchObject({
      type: 'shabbat',
      parsha: { en: 'Ha’azinu', he: 'האזינו' },
    });
  });

  it('gives fast days their times: dawn to nightfall, or sunset to nightfall for the major fasts', () => {
    const minor = find(grid.weeks, '2026-09-14').events[0].fast!;
    expect(minor.startsPreviousEvening).toBe(false);
    expect(civilDay(minor.start!, jerusalem.timeZone)).toBe('2026-09-14');
    expect(civilDay(minor.end!, jerusalem.timeZone)).toBe('2026-09-14');
    expect(minor.start!.getTime()).toBeLessThan(minor.end!.getTime());

    const major = find(grid.weeks, '2026-09-21').events[0].fast!;
    expect(major.startsPreviousEvening).toBe(true);
    expect(civilDay(major.start!, jerusalem.timeZone)).toBe('2026-09-20');
    expect(civilDay(major.end!, jerusalem.timeZone)).toBe('2026-09-21');
    // Yom Kippur is about 25 hours.
    const hours = (major.end!.getTime() - major.start!.getTime()) / 3_600_000;
    expect(hours).toBeGreaterThan(24);
    expect(hours).toBeLessThan(26.5);
  });

  it('gives candle lighting on the eve and havdalah on the last day of Shabbat and Yom Tov', () => {
    const friday = find(grid.weeks, '2026-09-18');
    expect(friday.times.map((t) => t.kind)).toEqual(['candles']);
    const shabbat = find(grid.weeks, '2026-09-19');
    expect(shabbat.times.map((t) => t.kind)).toEqual(['havdalah']);
    expect(shabbat.times[0].at.getTime()).toBeGreaterThan(friday.times[0].at.getTime());
    // Yom Kippur eve (Sunday 20th) and Yom Kippur itself (Monday 21st).
    expect(find(grid.weeks, '2026-09-20').times.map((t) => t.kind)).toEqual(['candles']);
    expect(find(grid.weeks, '2026-09-21').times.map((t) => t.kind)).toEqual(['havdalah']);
    // Weekdays have no times.
    expect(find(grid.weeks, '2026-09-16').times).toEqual([]);
  });

  it('counts the Omer with the day number, without a separate event id', () => {
    const april = monthGrid(2026, 4, opts(jerusalem));
    const day = find(april.weeks, '2026-04-04');
    const omer = day.events.find((e) => e.type === 'omer');
    expect(omer).toMatchObject({ omerDay: 2, holidayId: null });
  });
});

describe('Israel vs. diaspora', () => {
  it('keeps a second day of Yom Tov and a separate Simchat Torah only in the diaspora', () => {
    const israel = monthGrid(2026, 10, opts(jerusalem));
    const diaspora = monthGrid(2026, 10, opts(newYork));
    // 22 Tishrei is Shmini Atzeret everywhere; Simchat Torah is the 23rd only in the diaspora.
    expect(titles(find(israel.weeks, '2026-10-03'))).toContain('Shmini Atzeret');
    expect(find(israel.weeks, '2026-10-04').events).toEqual([]);
    expect(titles(find(diaspora.weeks, '2026-10-04'))).toEqual(['Simchat Torah']);
    expect(types(find(diaspora.weeks, '2026-10-04'))).toEqual(['yomtov']);
  });

  it('shows the second day of Rosh Hashana everywhere and Pesach VIII only in the diaspora', () => {
    const sept = monthGrid(2026, 9, opts(jerusalem));
    expect(titles(find(sept.weeks, '2026-09-13'))).toEqual(['Rosh Hashana II']);
    const israel = monthGrid(2027, 4, opts(jerusalem));
    const diaspora = monthGrid(2027, 4, opts(newYork));
    // Pesach 5787 begins Thursday 22 April 2027 (eve of 21st); the last day is 28 or 29 April.
    expect(titles(find(israel.weeks, '2027-04-28'))).toContain('Pesach VII');
    expect(titles(find(israel.weeks, '2027-04-29')).join()).not.toMatch(/Pesach/);
    expect(titles(find(diaspora.weeks, '2027-04-29'))).toContain('Pesach VIII');
  });

  it('reads the parsha of the year for the location (Israel is a week ahead after Pesach/Shavuot)', () => {
    const israel = monthGrid(2026, 10, opts(jerusalem));
    const diaspora = monthGrid(2026, 10, opts(newYork));
    // 10 Oct 2026: Bereshit in both (Simchat Torah was on 3rd/4th).
    expect(find(israel.weeks, '2026-10-10').events[0].parsha?.en).toBe('Bereshit');
    expect(find(diaspora.weeks, '2026-10-10').events[0].parsha?.en).toBe('Bereshit');
  });
});

describe('leap year 5787 (Adar I and Adar II)', () => {
  it('lays out the Hebrew months by hebcal month number and titles them', () => {
    const tishrei = monthGrid(5787, 7, opts(jerusalem, { mode: 'hebrew' }));
    expect(tishrei.title.en).toBe('Tishrei 5787');
    expect(tishrei.title.he).toContain('תשרי');
    expect(tishrei.weeks).toHaveLength(6);
    expect(tishrei.weeks.flat().filter((d) => d.inMonth)).toHaveLength(30);
    expect(tishrei.weeks[0][0].date).toBe('2026-09-06');
    expect(find(tishrei.weeks, '2026-09-12').inMonth).toBe(true);

    const adar1 = monthGrid(5787, 12, opts(jerusalem, { mode: 'hebrew' }));
    const adar2 = monthGrid(5787, 13, opts(jerusalem, { mode: 'hebrew' }));
    expect(adar1.title.en).toBe('Adar I 5787');
    expect(adar2.title.en).toBe('Adar II 5787');
    const inAdar1 = adar1.weeks.flat().filter((d) => d.inMonth);
    const inAdar2 = adar2.weeks.flat().filter((d) => d.inMonth);
    expect(inAdar1).toHaveLength(30);
    expect(inAdar2).toHaveLength(29);
    // Purim Katan is 14 Adar I; Ta'anit Esther and Purim are in Adar II.
    const katan = inAdar1.find((d) => d.hebrew.day === 14)!;
    expect(katan.events.map((e) => e.en)).toContain('Purim Katan');
    expect(katan.events.find((e) => e.en === 'Purim Katan')?.type).toBe('purim');
    const esther = inAdar2.find((d) => d.events.some((e) => e.key === "Ta'anit Esther"))!;
    expect(esther.hebrew.day).toBe(13);
    const purim = inAdar2.find((d) => d.events.some((e) => e.key === 'Purim'))!;
    expect(purim.hebrew.day).toBe(14);
    expect(purim.date).toBe('2027-03-23');
    expect(purim.events[0].holidayId).toBe('purim');
    // Rosh Chodesh spans two days when the previous month has 30 days.
    const rc = adar1.weeks.flat().filter((d) => d.events.some((e) => e.type === 'roshchodesh'));
    expect(rc.length).toBeGreaterThanOrEqual(1);
    expect(rc[0].events.find((e) => e.type === 'roshchodesh')?.holidayId).toBe('rosh-chodesh');
  });

  it('moves between Hebrew months across the year end and the leap month', () => {
    expect(shiftMonth('hebrew', 5787, 6, 1)).toEqual({ year: 5788, month: 7 });
    expect(shiftMonth('hebrew', 5787, 12, 1)).toEqual({ year: 5787, month: 13 });
    expect(shiftMonth('hebrew', 5787, 13, 1)).toEqual({ year: 5787, month: 1 });
    expect(shiftMonth('hebrew', 5788, 7, -1)).toEqual({ year: 5787, month: 6 });
    expect(shiftMonth('hebrew', 5787, 1, -1)).toEqual({ year: 5787, month: 13 });
    // A non-leap year has one Adar.
    expect(shiftMonth('hebrew', 5788, 11, 1)).toEqual({ year: 5788, month: 12 });
    expect(shiftMonth('hebrew', 5788, 12, 1)).toEqual({ year: 5788, month: 1 });
  });

  it('moves between civil months', () => {
    expect(shiftMonth('civil', 2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth('civil', 2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });

  it('finds the month that holds a day in either calendar', () => {
    expect(monthContaining('2026-09-27', 'civil')).toEqual({ year: 2026, month: 9 });
    expect(monthContaining('2026-09-27', 'hebrew')).toEqual({ year: 5787, month: 7 });
  });
});

describe('fasts that fall on Shabbat', () => {
  // 9 Av 5782 was Shabbat 6 August 2022, so Tisha B'Av was observed on Sunday 7 August (10 Av);
  // 17 Tammuz was likewise moved from Shabbat 16 July to Sunday 17 July.
  it("postpones Tisha B'Av from Shabbat (9 Av) to Sunday, starting the fast at Shabbat sunset", () => {
    const grid = monthGrid(2022, 8, opts(jerusalem));
    const saturday = find(grid.weeks, '2022-08-06');
    expect(saturday.hebrew).toMatchObject({ day: 9, monthName: 'Av' });
    expect(types(saturday)).toEqual(['shabbat']);
    const sunday = find(grid.weeks, '2022-08-07');
    expect(sunday.hebrew).toMatchObject({ day: 10, monthName: 'Av' });
    expect(sunday.events[0]).toMatchObject({ type: 'fast', holidayId: 'tisha-bav' });
    expect(sunday.events[0].fast).toMatchObject({ kind: 'major', startsPreviousEvening: true });
    expect(civilDay(sunday.events[0].fast!.start!, jerusalem.timeZone)).toBe('2022-08-06');
    expect(civilDay(sunday.events[0].fast!.end!, jerusalem.timeZone)).toBe('2022-08-07');
  });

  it('postpones the 17th of Tammuz from Shabbat to Sunday', () => {
    const grid = monthGrid(2022, 7, opts(newYork));
    expect(types(find(grid.weeks, '2022-07-16'))).not.toContain('fast');
    const sunday = find(grid.weeks, '2022-07-17');
    expect(sunday.events[0]).toMatchObject({ type: 'fast', holidayId: 'shiva-asar-btammuz' });
    expect(sunday.events[0].fast?.kind).toBe('minor');
  });

  it("keeps Tisha B'Av on Sunday 3 August 2025 when 9 Av is that Sunday", () => {
    const grid = monthGrid(2025, 8, opts(jerusalem));
    const sunday = find(grid.weeks, '2025-08-03');
    expect(sunday.hebrew.day).toBe(9);
    expect(sunday.events[0].holidayId).toBe('tisha-bav');
  });
});

describe('other days', () => {
  it('marks Chanukah, Tu BiShvat, Lag BaOmer and the modern days as their own types', () => {
    const dec = monthGrid(2026, 12, opts(jerusalem));
    const chanukah = dec.weeks.flat().filter((d) => d.events.some((e) => e.type === 'chanukah'));
    expect(chanukah.length).toBeGreaterThanOrEqual(7);
    expect(chanukah[0].events.find((e) => e.type === 'chanukah')?.holidayId).toBe('chanukah');

    const may = monthGrid(2026, 5, opts(jerusalem));
    const lag = may.weeks.flat().find((d) => d.events.some((e) => e.key === 'Lag BaOmer'))!;
    expect(lag.events.find((e) => e.key === 'Lag BaOmer')).toMatchObject({
      type: 'minor',
      holidayId: 'lag-baomer',
    });
    const minorKeys = (grid: typeof may) =>
      grid.weeks
        .flat()
        .flatMap((d) => d.events)
        .filter((e) => e.type === 'minor')
        .map((e) => e.key);
    expect(minorKeys(may)).toContain('Yom Yerushalayim');
    expect(minorKeys(monthGrid(2026, 4, opts(jerusalem)))).toEqual(
      expect.arrayContaining(['Yom HaShoah', 'Yom HaZikaron', "Yom HaAtzma'ut"]),
    );
    expect(minorKeys(monthGrid(2027, 1, opts(jerusalem)))).toContain('Tu BiShvat');
  });

  it('leaves out eves and the minor days the calendar does not cover', () => {
    const all = [
      ...monthGrid(2026, 9, opts(jerusalem)).weeks.flat(),
      ...monthGrid(2027, 3, opts(jerusalem)).weeks.flat(),
    ].flatMap((d) => d.events.map((e) => e.key));
    expect(all.some((k) => k.startsWith('Erev '))).toBe(false);
    expect(all).not.toContain('Leil Selichot');
    expect(all).not.toContain('Sigd');
  });

  it('calls the personal-dates hook for each day and lists those events', () => {
    const grid = monthGrid(
      2026,
      9,
      opts(jerusalem, {
        personal: (date) =>
          date === '2026-09-15'
            ? [{ type: 'personal', key: 'p1', holidayId: null, en: 'Yahrzeit', he: 'יאָרצייט' }]
            : [],
      }),
    );
    expect(types(find(grid.weeks, '2026-09-15'))).toEqual(['personal']);
  });
});

describe('agenda', () => {
  it('lists the next 60 days that have something on them, without the daily Omer', () => {
    const list = agenda('2026-03-25', 60, opts(jerusalem));
    expect(list[0].date >= '2026-03-25').toBe(true);
    expect(list.every((d) => d.date <= '2026-05-23')).toBe(true);
    expect(list.some((d) => d.events.some((e) => e.type === 'omer'))).toBe(false);
    expect(list.some((d) => d.events.some((e) => e.holidayId === 'pesach'))).toBe(true);
    // Fridays appear for their candle lighting.
    expect(list.some((d) => d.weekday === 5 && d.times.length > 0)).toBe(true);
  });
});

describe('currentCalendarDay', () => {
  it('stays on the civil day before sunset and moves to the next Hebrew day after it', () => {
    // Jerusalem, Monday 14 Sep 2026: sunset is about 18:20 local (15:20 UTC).
    expect(currentCalendarDay(new Date('2026-09-14T12:00:00Z'), jerusalem)).toBe('2026-09-14');
    expect(currentCalendarDay(new Date('2026-09-14T15:00:00Z'), jerusalem)).toBe('2026-09-14');
    expect(currentCalendarDay(new Date('2026-09-14T16:00:00Z'), jerusalem)).toBe('2026-09-15');
    // Past midnight local it is still the same Hebrew day as after sunset: the civil day itself.
    expect(currentCalendarDay(new Date('2026-09-14T22:30:00Z'), jerusalem)).toBe('2026-09-15');
    expect(currentCalendarDay(new Date('2026-09-15T02:00:00Z'), jerusalem)).toBe('2026-09-15');
  });

  it('follows the location, not the device', () => {
    // 20:30 in New York on 14 Sep is after sunset there; 10:30 is not.
    expect(currentCalendarDay(new Date('2026-09-15T00:30:00Z'), newYork)).toBe('2026-09-15');
    expect(currentCalendarDay(new Date('2026-09-14T14:30:00Z'), newYork)).toBe('2026-09-14');
  });
});
