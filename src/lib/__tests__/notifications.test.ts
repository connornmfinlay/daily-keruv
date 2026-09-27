import { getZmanim, Loc } from '../calendar';
import { defaultPrefs, NotificationPrefs, planNotifications, Reminder } from '../notifications';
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
const ALL = [0, 1, 2, 3, 4, 5, 6];

/** Default prefs without the preShabbat reminder, to test the daily reminders on their own. */
function dailyPrefs(): NotificationPrefs {
  const p = defaultPrefs();
  return { ...p, reminders: p.reminders.filter((r) => r.kind !== 'preShabbat') };
}

function clock(id: string, hhmm: string, days = ALL): Reminder {
  return { id, kind: 'custom', enabled: true, days, at: { type: 'clock', hhmm } };
}

function times(list: { reminderId: string; fireAt: Date }[], id: string): Date[] {
  return list.filter((n) => n.reminderId === id).map((n) => n.fireAt);
}

// Jerusalem is UTC+3 (IDT) throughout mid-October 2026.
const WED_14_OCT = new Date('2026-10-13T21:00:00Z'); // 00:00 local
const FRI_16_OCT = new Date('2026-10-15T21:00:00Z');
const SUN_11_OCT = new Date('2026-10-10T21:00:00Z');

describe('defaultPrefs', () => {
  it('has the sensible defaults from the brief', () => {
    const byId = Object.fromEntries(defaultPrefs().reminders.map((r) => [r.id, r]));
    expect(byId.shacharit.at).toEqual({ type: 'zman', zman: 'sunrise', offsetMinutes: 30 });
    expect(byId.mincha.at).toEqual({ type: 'zman', zman: 'sunset', offsetMinutes: -30 });
    expect(byId.maariv.at).toEqual({ type: 'zman', zman: 'tzeit', offsetMinutes: 10 });
    expect(byId.dailyLearning.at).toEqual({ type: 'clock', hhmm: '20:00' });
    expect(byId.preShabbat.at).toMatchObject({ type: 'zman', offsetMinutes: -60 });
    expect(byId.preShabbat.titleKey).toBe('notifications.preShabbatRule');
  });
});

describe('planNotifications', () => {
  it('computes zman-relative and clock times', () => {
    const plan = planNotifications(dailyPrefs(), WED_14_OCT, 1, JERUSALEM, OPTS);
    const z = getZmanim(new Date('2026-10-14T09:00:00Z'), JERUSALEM);
    expect(times(plan, 'shacharit')).toEqual([new Date(z.sunrise!.getTime() + 30 * MIN)]);
    expect(times(plan, 'mincha')).toEqual([new Date(z.sunset!.getTime() - 30 * MIN)]);
    expect(times(plan, 'maariv')).toEqual([new Date(z.tzeit!.getTime() + 10 * MIN)]);
    expect(times(plan, 'dailyLearning')).toEqual([new Date('2026-10-14T17:00:00Z')]);
    const sorted = [...plan].sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
    expect(plan).toEqual(sorted);
    expect(plan.find((n) => n.reminderId === 'shacharit')?.kind).toBe('shacharit');
  });

  it('skips times before `from`', () => {
    const noon = new Date('2026-10-14T09:00:00Z');
    const plan = planNotifications(dailyPrefs(), noon, 1, JERUSALEM, OPTS);
    expect(times(plan, 'shacharit')).toEqual([]);
    expect(times(plan, 'mincha')).toHaveLength(1);
  });

  it('skips disabled reminders', () => {
    const prefs: NotificationPrefs = {
      reminders: [{ ...clock('a', '12:00'), enabled: false }],
      quietHours: null,
    };
    expect(planNotifications(prefs, WED_14_OCT, 1, JERUSALEM, OPTS)).toEqual([]);
  });

  it('filters by weekday', () => {
    const prefs: NotificationPrefs = { reminders: [clock('mon', '12:00', [1])], quietHours: null };
    const plan = planNotifications(prefs, SUN_11_OCT, 7, JERUSALEM, OPTS);
    expect(times(plan, 'mon')).toEqual([new Date('2026-10-12T09:00:00Z')]);
  });

  it('drops times inside Shabbat and allows them after havdalah', () => {
    const plan = planNotifications(dailyPrefs(), FRI_16_OCT, 3, JERUSALEM, OPTS);
    const [w] = getRestWindows(FRI_16_OCT, new Date('2026-10-18T21:00:00Z'), JERUSALEM, OPTS);
    for (const n of plan) expect(n.fireAt >= w.start && n.fireAt < w.end).toBe(false);

    const onDay = (id: string, iso: string) =>
      times(plan, id).filter((d) => d.toISOString().startsWith(iso)).length;
    // Friday: morning and Mincha kept, Maariv and 20:00 learning (after candle lighting) dropped.
    expect(onDay('shacharit', '2026-10-16')).toBe(1);
    expect(onDay('mincha', '2026-10-16')).toBe(1);
    expect(onDay('dailyLearning', '2026-10-16')).toBe(0);
    const fridayMaariv = times(plan, 'maariv').filter((d) => d < w.end);
    expect(fridayMaariv).toEqual([]);
    // Saturday: everything before havdalah dropped; Maariv and 20:00 after havdalah allowed.
    expect(onDay('shacharit', '2026-10-17')).toBe(0);
    expect(onDay('mincha', '2026-10-17')).toBe(0);
    const satMaariv = times(plan, 'maariv').filter((d) => d > w.start && d < new Date('2026-10-17T21:00:00Z'));
    expect(satMaariv).toHaveLength(1);
    expect(satMaariv[0].getTime()).toBeGreaterThanOrEqual(w.end.getTime());
    expect(onDay('dailyLearning', '2026-10-17')).toBe(1);
    // Sunday: all four.
    expect(plan.filter((n) => n.fireAt >= new Date('2026-10-17T21:00:00Z'))).toHaveLength(4);
  });

  it('drops times inside Yom Tov (Pesach VII-VIII 2027, diaspora)', () => {
    // Tue 27 Apr 2027 00:00 EDT (UTC-4) for 3 days: window runs Tue evening -> Thu night.
    const from = new Date('2027-04-27T04:00:00Z');
    const plan = planNotifications(dailyPrefs(), from, 3, NEW_YORK, OPTS);
    const [w] = getRestWindows(from, new Date('2027-04-30T04:00:00Z'), NEW_YORK, OPTS);
    expect(w.kind).toBe('yomtov');
    for (const n of plan) expect(n.fireAt >= w.start && n.fireAt < w.end).toBe(false);
    const wed = plan.filter(
      (n) => n.fireAt >= new Date('2027-04-28T04:00:00Z') && n.fireAt < new Date('2027-04-29T04:00:00Z'),
    );
    expect(wed).toEqual([]);
    expect(times(plan, 'shacharit')[0].toISOString().startsWith('2027-04-27')).toBe(true);
    expect(times(plan, 'maariv').some((d) => d >= w.end)).toBe(true);
  });

  it('drops times inside quiet hours (daytime range)', () => {
    const prefs: NotificationPrefs = {
      reminders: [clock('a', '09:00'), clock('b', '12:00'), clock('c', '10:00')],
      quietHours: { start: '08:30', end: '10:00' },
    };
    const plan = planNotifications(prefs, WED_14_OCT, 1, JERUSALEM, OPTS);
    expect(plan.map((n) => n.reminderId)).toEqual(['c', 'b']);
  });

  it('drops times inside quiet hours (overnight range)', () => {
    const prefs: NotificationPrefs = {
      reminders: [clock('late', '23:00'), clock('early', '06:30'), clock('noon', '12:00'), clock('seven', '07:00')],
      quietHours: { start: '22:00', end: '07:00' },
    };
    const plan = planNotifications(prefs, WED_14_OCT, 1, JERUSALEM, OPTS);
    expect(plan.map((n) => n.reminderId)).toEqual(['seven', 'noon']);
  });

  it('fires preShabbat once per rest window, 60 min before candle lighting', () => {
    const prefs: NotificationPrefs = {
      reminders: defaultPrefs().reminders.filter((r) => r.kind === 'preShabbat'),
      quietHours: null,
    };
    const plan = planNotifications(prefs, SUN_11_OCT, 14, JERUSALEM, OPTS);
    const windows = getRestWindows(SUN_11_OCT, new Date('2026-10-24T21:00:00Z'), JERUSALEM, OPTS);
    expect(plan).toHaveLength(2);
    expect(plan.map((n) => n.fireAt)).toEqual(
      windows.map((w) => new Date(w.start.getTime() - 60 * MIN)),
    );
    expect(plan.every((n) => n.kind === 'preShabbat' && n.titleKey === 'notifications.preShabbatRule')).toBe(true);
  });

  it('fires preShabbat once for a merged Shabbat + Yom Tov window', () => {
    const prefs: NotificationPrefs = {
      reminders: defaultPrefs().reminders.filter((r) => r.kind === 'preShabbat'),
      quietHours: null,
    };
    // Wed 30 Sep 2026, NY: Shabbat 3 Oct (Shemini Atzeret) + Simchat Torah 4 Oct form one window.
    const from = new Date('2026-09-30T04:00:00Z');
    const plan = planNotifications(prefs, from, 7, NEW_YORK, OPTS);
    expect(plan).toHaveLength(1);
    expect(plan[0].fireAt.toISOString().startsWith('2026-10-02')).toBe(true);
  });
});
