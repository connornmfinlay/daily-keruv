import { getZmanim, Loc } from '../calendar';
import { defaultPrefs, NotificationPrefs, planNotifications } from '../notifications';
import { getRestWindows, RestOpts } from '../shabbat';

const JERUSALEM: Loc = {
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
  name: 'Jerusalem',
};

const NEW_YORK: Loc = {
  latitude: 40.7128,
  longitude: -74.006,
  timeZone: 'America/New_York',
  israel: false,
  name: 'New York',
};

const OPTS: RestOpts = { candleLightingMinutes: 18, havdalahMinutes: 0 };
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

const only = (...ids: string[]): NotificationPrefs => ({
  reminders: defaultPrefs().reminders.filter((r) => ids.includes(r.id)),
  quietHours: null,
});

const clockIn = (date: Date, tz: string) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);

/** Planned notifications that fall inside a Shabbat / Yom Tov window. */
function inRest(plan: { fireAt: Date }[], loc: Loc, from: Date, days: number) {
  const windows = getRestWindows(from, new Date(from.getTime() + (days + 1) * DAY), loc, OPTS);
  return plan.filter((n) => windows.some((w) => w.start <= n.fireAt && n.fireAt < w.end));
}

// Local midnights: Jerusalem is UTC+3 and New York UTC-4 through the autumn holidays.
const SEP_7_JLM = new Date('2026-09-06T21:00:00Z');
const SEP_7_NYC = new Date('2026-09-07T04:00:00Z');

describe('holiday reminder defaults', () => {
  it('are on by default', () => {
    const on = defaultPrefs()
      .reminders.filter((r) => r.enabled)
      .map((r) => r.id);
    expect(on).toEqual(expect.arrayContaining(['holidayPrep', 'fastEve', 'fastDay', 'chanukah']));
  });
});

describe('fast-day reminders', () => {
  it.each([
    ['Jerusalem', JERUSALEM, SEP_7_JLM],
    ['New York', NEW_YORK, SEP_7_NYC],
  ])('Yom Kippur in %s: the eve note has the start and end, the day itself is dropped', (_n, loc, from) => {
    const plan = planNotifications(only('fastEve', 'fastDay'), from, 28, loc, OPTS);
    const eve = plan.filter((n) => n.kind === 'fastEve' && n.params?.holidayId === 'yom-kippur');
    expect(eve).toHaveLength(1);
    expect(eve[0].titleKey).toBe('holidayReminders.fastEveMajor');

    const windows = getRestWindows(from, new Date(from.getTime() + 29 * DAY), loc, OPTS);
    const yk = windows.find((w) => w.kind === 'yomtov')!;
    // Starts at candle lighting, ends at tzeit the next evening, and is sent before it starts.
    expect(eve[0].fireAt < yk.start).toBe(true);
    expect(eve[0].params?.begins).toBe(clockIn(yk.start, loc.timeZone));
    const tzeit = getZmanim(new Date(yk.start.getTime() + DAY), loc).tzeit!;
    expect(eve[0].params?.ends).toBe(clockIn(tzeit, loc.timeZone));

    // The morning reminder would land inside Yom Kippur, so it is dropped.
    expect(plan.filter((n) => n.kind === 'fastDay' && n.params?.holidayId === 'yom-kippur')).toHaveLength(0);
    expect(inRest(plan, loc, from, 28)).toEqual([]);
  });

  it('Tzom Gedalia (Mon 14 Sep 2026) is a minor fast that starts at dawn', () => {
    const plan = planNotifications(only('fastEve', 'fastDay'), SEP_7_JLM, 10, JERUSALEM, OPTS);
    const day = plan.filter((n) => n.kind === 'fastDay' && n.params?.holidayId === 'tzom-gedalia');
    expect(day).toHaveLength(1);
    expect(day[0].titleKey).toBe('holidayReminders.fastDayMinor');
    const z = getZmanim(day[0].fireAt, JERUSALEM);
    expect(day[0].params?.begins).toBe(clockIn(z.alotHaShachar!, JERUSALEM.timeZone));
    expect(day[0].params?.ends).toBe(clockIn(z.tzeit!, JERUSALEM.timeZone));
    expect(day[0].fireAt < z.alotHaShachar!).toBe(true);
    // The evening before is the second day of Rosh Hashana, so the meal note is dropped.
    const eve = plan.filter((n) => n.kind === 'fastEve' && n.params?.holidayId === 'tzom-gedalia');
    expect(eve).toHaveLength(0);
    expect(inRest(plan, JERUSALEM, SEP_7_JLM, 10)).toEqual([]);
  });

  it('a fast day pays no attention to the days-of-week setting', () => {
    const prefs = only('fastDay');
    prefs.reminders[0] = { ...prefs.reminders[0], days: [] };
    const plan = planNotifications(prefs, SEP_7_JLM, 10, JERUSALEM, OPTS);
    expect(plan.some((n) => n.params?.holidayId === 'tzom-gedalia')).toBe(true);
  });
});

describe('erev Yom Tov warning', () => {
  it('uses the Yom Tov wording before a Yom Tov window and the Shabbat wording before Shabbat', () => {
    const plan = planNotifications(only('preShabbat'), SEP_7_JLM, 28, JERUSALEM, OPTS);
    // Yom Kippur (Mon 21 Sep) begins on Sunday evening: a Yom Tov-only window.
    const yk = plan.find((n) => n.fireAt.toISOString().startsWith('2026-09-20'))!;
    expect(yk.titleKey).toBe('holidayReminders.preYomTovRule');
    expect(plan.map((n) => n.titleKey)).toContain('notifications.preShabbatRule');
    expect(inRest(plan, JERUSALEM, SEP_7_JLM, 28)).toEqual([]);
  });
});

describe('holiday prep reminders', () => {
  it('fire the longest lead before Sukkot, in Israel and the diaspora, never inside a rest window', () => {
    // Sukkot 2026 begins Fri 25 Sep in the evening; the longest prep lead is 28 days, which is
    // Shabbat 29 Aug, so the reminder moves to Friday 28 Aug (29 days ahead).
    const from = new Date('2026-08-27T21:00:00Z');
    for (const loc of [JERUSALEM, NEW_YORK]) {
      const plan = planNotifications(only('holidayPrep'), from, 40, loc, OPTS);
      const sukkot = plan.filter((n) => n.params?.holidayId === 'sukkot');
      expect(sukkot.length).toBeGreaterThanOrEqual(1);
      expect(sukkot[0].titleKey).toBe('holidayReminders.prep');
      expect(sukkot[0].params?.days).toBe(29);
      expect(clockIn(sukkot[0].fireAt, loc.timeZone)).toBe('09:00');
      expect(inRest(plan, loc, from, 40)).toEqual([]);
    }
  });

  it('plans a 28-day lead from a 7-day plan, while other kinds keep the 7-day horizon', () => {
    const from = new Date('2026-08-27T21:00:00Z');
    for (const loc of [JERUSALEM, NEW_YORK]) {
      const prefs = only('holidayPrep', 'shacharit');
      const plan = planNotifications(prefs, from, 7, loc, OPTS);
      const sukkot = plan.filter((n) => n.params?.holidayId === 'sukkot');
      expect(sukkot.length).toBeGreaterThanOrEqual(1);
      expect(sukkot[0].params?.days).toBe(29);
      expect(inRest(plan, loc, from, 40)).toEqual([]);
      // Prep reminders reach past the week; nothing else does.
      const weekEnd = from.getTime() + 8 * DAY;
      expect(plan.some((n) => n.kind === 'holidayPrep' && n.fireAt.getTime() > weekEnd)).toBe(true);
      expect(
        plan.filter((n) => n.kind !== 'holidayPrep' && n.fireAt.getTime() > weekEnd),
      ).toEqual([]);
    }
  });

  it('does not fire on Shabbat or Yom Tov itself', () => {
    const from = new Date('2026-08-01T00:00:00Z');
    const plan = planNotifications(only('holidayPrep'), from, 120, NEW_YORK, OPTS);
    expect(plan.length).toBeGreaterThan(3);
    expect(inRest(plan, NEW_YORK, from, 120)).toEqual([]);
  });
});

describe('Chanukah candle lighting', () => {
  it.each([
    ['Jerusalem', JERUSALEM, new Date('2026-12-02T22:00:00Z')],
    ['New York', NEW_YORK, new Date('2026-12-03T05:00:00Z')],
  ])('lights on eight evenings in %s, around Shabbat', (_n, loc, from) => {
    const plan = planNotifications(only('chanukah'), from, 10, loc, OPTS);
    expect(plan.map((n) => n.params?.night)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    const shabbat = getRestWindows(from, new Date(from.getTime() + 11 * DAY), loc, OPTS).find(
      (w) => w.start > from,
    )!;
    // Night 1 is Friday 4 Dec: half an hour before Shabbat candle lighting.
    expect(plan[0].fireAt.getTime()).toBe(shabbat.start.getTime() - 30 * MIN);
    // Night 2 is Saturday night: at havdalah rather than inside Shabbat.
    expect(plan[1].fireAt.getTime()).toBe(shabbat.end.getTime());
    expect(inRest(plan, loc, from, 10)).toEqual([]);
  });
});

describe('Israel vs diaspora', () => {
  it('keeps Sunday 4 Oct 2026 open in Israel but closed in the diaspora (Simchat Torah)', () => {
    const shacharit = (loc: Loc, from: Date) =>
      planNotifications(only('shacharit'), from, 3, loc, OPTS).map((n) => n.fireAt.toISOString());
    const israel = shacharit(JERUSALEM, new Date('2026-10-02T21:00:00Z'));
    const diaspora = shacharit(NEW_YORK, new Date('2026-10-03T04:00:00Z'));
    expect(israel.some((t) => t.startsWith('2026-10-04'))).toBe(true);
    expect(diaspora.some((t) => t.startsWith('2026-10-04'))).toBe(false);
  });
});

describe('switching off', () => {
  it('plans nothing for disabled holiday reminders', () => {
    const prefs = only('holidayPrep', 'fastEve', 'fastDay', 'chanukah', 'preShabbat');
    prefs.reminders = prefs.reminders.map((r) => ({ ...r, enabled: false }));
    expect(planNotifications(prefs, SEP_7_JLM, 28, JERUSALEM, OPTS)).toEqual([]);
  });
});
