import { Loc } from '../calendar';
import {
  countedNights,
  currentOrNextOmerDates,
  getOmerDates,
  getOmerStatus,
  omerCountOnEvening,
  omerCountText,
  omerKey,
  omerTonightIsRest,
} from '../omer';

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
const opts = { candleLightingMinutes: 18, havdalahMinutes: 0 };

// Year 5786: 15 Nisan = Thu 2 Apr 2026, 4 Sivan = Wed 20 May, Shavuot (6 Sivan) = Fri 22 May.
describe('omerCountOnEvening', () => {
  it('starts with night 1 on the evening of 15 Nisan', () => {
    expect(omerCountOnEvening(new Date(2026, 3, 1, 12))).toBeNull(); // eve of Pesach
    expect(omerCountOnEvening(new Date(2026, 3, 2, 12))).toMatchObject({ night: 1, weeks: 0, days: 1, year: 5786 });
  });

  it('ends with night 49 on the evening of 4 Sivan', () => {
    expect(omerCountOnEvening(new Date(2026, 4, 20, 12))).toMatchObject({ night: 49, weeks: 7, days: 0 });
    expect(omerCountOnEvening(new Date(2026, 4, 21, 12))).toBeNull(); // eve of Shavuot: no count
  });

  it('splits weeks and days', () => {
    expect(omerCountOnEvening(new Date(2026, 3, 9, 12))).toMatchObject({ night: 8, weeks: 1, days: 1 });
  });
});

describe('getOmerStatus (Jerusalem)', () => {
  // 2 Apr 2026: tzeit is about 19:2x local (UTC+3).
  it('is still the previous night before tzeit and the new count after it', () => {
    const before = getOmerStatus(new Date('2026-04-03T15:00:00Z'), jerusalem); // 18:00, Fri 3 Apr
    expect(before).toMatchObject({ night: 1, afterTzeit: false });
    const after = getOmerStatus(new Date('2026-04-03T17:30:00Z'), jerusalem); // 20:30
    expect(after).toMatchObject({ night: 2, afterTzeit: true });
  });

  it('counts night 1 on the evening of 15 Nisan', () => {
    const evening = getOmerStatus(new Date('2026-04-02T17:30:00Z'), jerusalem); // 20:30 Thu
    expect(evening).toMatchObject({ night: 1, afterTzeit: true });
    // Before tzeit that day it is not yet the Omer.
    expect(getOmerStatus(new Date('2026-04-02T10:00:00Z'), jerusalem)).toBeNull();
  });

  it('is null outside the Omer, and after the 49th night has passed', () => {
    expect(getOmerStatus(new Date('2026-09-27T05:00:00Z'), jerusalem)).toBeNull();
    // Evening of 5 Sivan (Thu 21 May) is the start of Shavuot: no count.
    expect(getOmerStatus(new Date('2026-05-21T17:30:00Z'), jerusalem)).toBeNull();
    // Day 49 itself (before tzeit on 5 Sivan) still shows the 49th count.
    expect(getOmerStatus(new Date('2026-05-21T10:00:00Z'), jerusalem)).toMatchObject({ night: 49, afterTzeit: false });
  });

  it('uses the civil day at the location, not the device zone', () => {
    // 22:00 UTC on 2 Apr: 01:00 on 3 Apr in Jerusalem (still night 1), 18:00 on 2 Apr in New York (not yet).
    const instant = new Date('2026-04-02T22:00:00Z');
    expect(getOmerStatus(instant, jerusalem)).toMatchObject({ night: 1, afterTzeit: false });
    expect(getOmerStatus(instant, newYork)).toBeNull();
    // 03:00 UTC on 3 Apr is 23:00 on 2 Apr in New York: after tzeit, night 1.
    expect(getOmerStatus(new Date('2026-04-03T03:00:00Z'), newYork)).toMatchObject({ night: 1, afterTzeit: true });
  });
});

describe('omerTonightIsRest', () => {
  it('is true on night 1 in the diaspora (second seder night) but not in Israel', () => {
    const thursday = new Date('2026-04-02T17:00:00Z');
    expect(omerTonightIsRest(thursday, newYork, opts)).toBe(true);
    expect(omerTonightIsRest(thursday, jerusalem, opts)).toBe(false);
  });

  it('is true on Friday and false on an ordinary weeknight', () => {
    expect(omerTonightIsRest(new Date('2026-04-10T12:00:00Z'), jerusalem, opts)).toBe(true); // Fri 10 Apr
    expect(omerTonightIsRest(new Date('2026-04-14T12:00:00Z'), jerusalem, opts)).toBe(false); // Tue
  });
});

describe('getOmerDates', () => {
  it('gives the season dates for 5786', () => {
    const d = getOmerDates(5786);
    expect(d.firstEvening.getDate()).toBe(2);
    expect(d.firstEvening.getMonth()).toBe(3);
    expect(d.lastEvening.getMonth()).toBe(4);
    expect(d.lastEvening.getDate()).toBe(20);
    expect(d.lagBaOmer.getMonth()).toBe(4);
    expect(d.lagBaOmer.getDate()).toBe(5);
    expect(d.shavuot.getDate()).toBe(22);
  });

  it('puts Lag BaOmer on the 33rd day of the Omer', () => {
    const d = getOmerDates(5786);
    // The 33rd count is said the evening before Lag BaOmer.
    const eve = new Date(d.lagBaOmer);
    eve.setDate(eve.getDate() - 1);
    expect(omerCountOnEvening(eve)?.night).toBe(33);
  });
});

describe('omerCountText', () => {
  it('English: days only, then weeks, then weeks and days', () => {
    expect(omerCountText(1, 'en')).toBe('Today is 1 day of the Omer.');
    expect(omerCountText(6, 'en')).toBe('Today is 6 days of the Omer.');
    expect(omerCountText(7, 'en')).toBe('Today is 7 days, which is 1 week, of the Omer.');
    expect(omerCountText(8, 'en')).toBe('Today is 8 days, which is 1 week and 1 day, of the Omer.');
    expect(omerCountText(33, 'en')).toBe('Today is 33 days, which is 4 weeks and 5 days, of the Omer.');
    expect(omerCountText(49, 'en')).toBe('Today is 49 days, which is 7 weeks, of the Omer.');
  });

  it('Hebrew: number forms with nikud', () => {
    expect(omerCountText(1, 'he')).toBe('הַיּוֹם יוֹם אֶחָד בָּעֹמֶר.');
    expect(omerCountText(2, 'he')).toBe('הַיּוֹם שְׁנֵי יָמִים בָּעֹמֶר.');
    expect(omerCountText(7, 'he')).toBe('הַיּוֹם שִׁבְעָה יָמִים, שֶׁהֵם שָׁבוּעַ אֶחָד בָּעֹמֶר.');
    expect(omerCountText(8, 'he')).toBe('הַיּוֹם שְׁמוֹנָה יָמִים, שֶׁהֵם שָׁבוּעַ אֶחָד וְיוֹם אֶחָד בָּעֹמֶר.');
    expect(omerCountText(10, 'he')).toContain('עֲשָׂרָה יָמִים, שֶׁהֵם שָׁבוּעַ אֶחָד וּשְׁלֹשָׁה יָמִים');
    expect(omerCountText(11, 'he')).toContain('אַחַד עָשָׂר יוֹם');
    expect(omerCountText(16, 'he')).toContain('שִׁשָּׁה עָשָׂר יוֹם, שֶׁהֵם שְׁנֵי שָׁבוּעוֹת וּשְׁנֵי יָמִים');
    expect(omerCountText(21, 'he')).toContain('אֶחָד וְעֶשְׂרִים יוֹם, שֶׁהֵם שְׁלֹשָׁה שָׁבוּעוֹת בָּעֹמֶר');
    expect(omerCountText(22, 'he')).toContain('שְׁנַיִם וְעֶשְׂרִים יוֹם');
    expect(omerCountText(30, 'he')).toContain('שְׁלֹשִׁים יוֹם');
    expect(omerCountText(49, 'he')).toBe(
      'הַיּוֹם תִּשְׁעָה וְאַרְבָּעִים יוֹם, שֶׁהֵם שִׁבְעָה שָׁבוּעוֹת בָּעֹמֶר.',
    );
  });

  it('Sephardi wording uses "לָעֹמֶר" right after the days, as in Siddur Edot HaMizrach', () => {
    expect(omerCountText(1, 'he', 'sephardi')).toBe('הַיּוֹם יוֹם אֶחָד לָעֹמֶר.');
    expect(omerCountText(7, 'he', 'sephardi')).toBe('הַיּוֹם שִׁבְעָה יָמִים לָעֹמֶר, שֶׁהֵם שָׁבוּעַ אֶחָד.');
    expect(omerCountText(8, 'he', 'sephardi')).toBe(
      'הַיּוֹם שְׁמוֹנָה יָמִים לָעֹמֶר, שֶׁהֵם שָׁבוּעַ אֶחָד וְיוֹם אֶחָד.',
    );
  });

  it('builds a sentence for every night in both languages', () => {
    for (let n = 1; n <= 49; n++) {
      expect(omerCountText(n, 'en')).toMatch(/^Today is /);
      expect(omerCountText(n, 'he')).not.toMatch(/undefined/);
    }
  });
});

describe('currentOrNextOmerDates', () => {
  it('gives the coming season before Pesach and the running one during it', () => {
    expect(currentOrNextOmerDates(new Date(2026, 0, 15, 12)).firstEvening).toEqual(getOmerDates(5786).firstEvening);
    expect(currentOrNextOmerDates(new Date(2026, 4, 1, 12)).lagBaOmer).toEqual(getOmerDates(5786).lagBaOmer);
  });

  it('rolls on to the next year once the last count has passed', () => {
    expect(currentOrNextOmerDates(new Date(2026, 4, 20, 12)).lastEvening).toEqual(getOmerDates(5786).lastEvening);
    const next = currentOrNextOmerDates(new Date(2026, 4, 21, 12));
    expect(next.firstEvening).toEqual(getOmerDates(5787).firstEvening);
    expect(next.firstEvening.getFullYear()).toBe(2027);
    // Autumn is also before the next Pesach.
    expect(currentOrNextOmerDates(new Date(2026, 9, 1, 12)).firstEvening.getFullYear()).toBe(2027);
  });
});

describe('countedNights', () => {
  it('lists the counted nights of one year in order', () => {
    const counted = { [omerKey(5786, 3)]: true, [omerKey(5786, 1)]: true, [omerKey(5785, 9)]: true } as Record<string, true>;
    expect(countedNights(counted, 5786)).toEqual([1, 3]);
    expect(countedNights(counted, 5787)).toEqual([]);
  });
});
