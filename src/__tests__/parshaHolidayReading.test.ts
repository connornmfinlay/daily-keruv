import { HebrewCalendar } from '@hebcal/core';

import { formatReadingRefs, getParshaWeek, holidayReadingSummary } from '../lib/parsha';

// Tishrei 5787: Rosh Hashana is Sat 12 Sep 2026, Sukkot starts Sat 26 Sep, and Shmini Atzeret is Sat 3 Oct.
const day = (m: number, d: number) => new Date(2026, m - 1, d, 12);

describe('holiday reading on a Shabbat that replaces the parsha', () => {
  it('names Rosh Hashana and its reading', () => {
    const week = getParshaWeek(day(9, 12), false);
    expect(week.holiday).toBe(true);
    expect(week.reading).toEqual({ holidayId: 'rosh-hashana', refs: ['Genesis 21:1-34', 'Numbers 29:1-6'] });
  });

  it('names the first day of Sukkot', () => {
    const week = getParshaWeek(day(9, 26), false);
    expect(week.reading).toEqual({
      holidayId: 'sukkot',
      refs: ['Leviticus 22:26-23:44', 'Numbers 29:12-16'],
    });
  });

  it('reads different portions for Shmini Atzeret in the Diaspora and in Israel', () => {
    expect(getParshaWeek(day(10, 3), false).reading?.refs[0]).toBe('Deuteronomy 14:22-16:17');
    expect(getParshaWeek(day(10, 3), true).reading?.refs[0]).toBe('Deuteronomy 33:1-34:12');
  });

  it('is found from any day of the week', () => {
    expect(getParshaWeek(day(9, 28), false).reading?.holidayId).toBe('sukkot');
  });

  it('is null on an ordinary week', () => {
    const week = getParshaWeek(day(10, 10), false);
    expect(week.holiday).toBe(false);
    expect(week.reading).toBeNull();
  });

  it('formats refs for display', () => {
    const reading = getParshaWeek(day(9, 12), false).reading!;
    expect(formatReadingRefs(reading, 'en')).toBe('Genesis 21:1–34 · Numbers 29:1–6');
    expect(formatReadingRefs(reading, 'he')).toBe('בראשית 21:1–34 · במדבר 29:1–6');
  });

  it('finds a Torah reading, and no megillah, for every chag Shabbat from 5780 to 5800', () => {
    let checked = 0;
    for (const il of [false, true]) {
      for (let year = 5780; year <= 5800; year++) {
        const sedra = HebrewCalendar.getSedra(year, il);
        for (const event of HebrewCalendar.getHolidaysForYearArray(year, il)) {
          const hd = event.getDate();
          if (hd.getDay() !== 6 || !sedra.lookup(hd).chag) continue;
          const week = getParshaWeek(hd.greg(), il);
          expect(week.reading?.refs.length).toBeGreaterThan(0);
          for (const ref of week.reading?.refs ?? []) {
            expect(ref).toMatch(/^(Genesis|Exodus|Leviticus|Numbers|Deuteronomy) /);
          }
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(30);
  });

  it('has its own summary, in both languages, for every chag Shabbat reading from 5780 to 5800', () => {
    let checked = 0;
    for (const il of [false, true]) {
      for (let year = 5780; year <= 5800; year++) {
        const sedra = HebrewCalendar.getSedra(year, il);
        for (const event of HebrewCalendar.getHolidaysForYearArray(year, il)) {
          const hd = event.getDate();
          if (hd.getDay() !== 6 || !sedra.lookup(hd).chag) continue;
          const reading = getParshaWeek(hd.greg(), il).reading!;
          for (const lang of ['en', 'he'] as const) {
            const text = holidayReadingSummary(reading, lang);
            expect(text?.length).toBeGreaterThan(200);
          }
          // A passage-specific summary, not the holiday's general blurb.
          expect(holidayReadingSummary(reading, 'en')).not.toMatch(/^The Jewish new year, on 1 and 2/);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(30);
  });

  it('falls back to the holiday blurb for a passage with no summary', () => {
    const text = holidayReadingSummary({ holidayId: 'shavuot', refs: ['Ruth 1:1-4:22'] }, 'en');
    expect(text).toMatch(/Festival of Weeks/);
    expect(holidayReadingSummary({ holidayId: 'nope', refs: [] }, 'en')).toBeNull();
  });
});
