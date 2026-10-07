import * as Notifications from 'expo-notifications';

import { defaultPrefs, type NotificationPrefs, type Reminder } from '../../lib/notifications';
import { MAX_SCHEDULED, PLAN_DAYS, rescheduleNotifications, selectScheduled } from '../scheduler';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const mocked = jest.mocked(Notifications);

const jerusalem = {
  name: 'Jerusalem',
  latitude: 31.7683,
  longitude: 35.2137,
  timeZone: 'Asia/Jerusalem',
  israel: true,
};
const restOpts = { candleLightingMinutes: 40, havdalahMinutes: 0 };
// Sunday 2026-10-11 09:00 in Jerusalem (after Sukkot, before the next Shabbat).
const now = new Date('2026-10-11T06:00:00Z');
const t = (key: string) => `t:${key}`;

function granted(status: 'granted' | 'denied', canAskAgain = true) {
  return { status, granted: status === 'granted', canAskAgain, expires: 'never' } as never;
}

describe('rescheduleNotifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocked.getPermissionsAsync.mockResolvedValue(granted('granted'));
    mocked.requestPermissionsAsync.mockResolvedValue(granted('granted'));
    mocked.cancelAllScheduledNotificationsAsync.mockResolvedValue();
    mocked.scheduleNotificationAsync.mockResolvedValue('id');
  });

  it('cancels first, then schedules the planned notifications at their fire times', async () => {
    const order: string[] = [];
    mocked.cancelAllScheduledNotificationsAsync.mockImplementation(async () => {
      order.push('cancel');
    });
    mocked.scheduleNotificationAsync.mockImplementation(async () => {
      order.push('schedule');
      return 'id';
    });

    const count = await rescheduleNotifications({
      prefs: defaultPrefs(),
      location: jerusalem,
      restOpts,
      now,
      t,
    });

    expect(count).toBeGreaterThan(0);
    expect(order[0]).toBe('cancel');
    expect(order.filter((o) => o === 'cancel')).toHaveLength(1);
    expect(order.slice(1).every((o) => o === 'schedule')).toBe(true);
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledTimes(count);

    const requests = mocked.scheduleNotificationAsync.mock.calls.map(([r]) => r);
    const dates = requests.map((r) => (r.trigger as { date: Date }).date.getTime());
    expect(dates).toEqual([...dates].sort((a, b) => a - b));
    expect(dates.every((d) => d >= now.getTime())).toBe(true);
    const first = requests[0];
    expect(first.trigger).toMatchObject({ type: 'date' });
    expect(first.content.title).toBe('t:notifications.appName');
    expect(first.content.body).toMatch(/^t:notifications\./);
    expect(requests.some((r) => r.content.body === 't:notifications.preShabbatRule')).toBe(true);
    // Tapping the Havdalah reminder opens Maariv, which ends with Havdalah at home.
    const havdalah = requests.find((r) => r.content.body === 't:havdalah.shabbat');
    expect(havdalah?.content.data).toEqual({ route: '/siddur/maariv' });
  });

  it(`caps the number scheduled at ${MAX_SCHEDULED}`, async () => {
    const base = defaultPrefs();
    const many: NotificationPrefs = {
      quietHours: null,
      reminders: [
        ...Array.from(
          { length: 12 },
          (_, i): Reminder => ({
            id: `custom${i}`,
            kind: 'custom',
            enabled: true,
            days: [0, 1, 2, 3, 4, 5, 6],
            at: { type: 'clock', hhmm: `${String(10 + i).padStart(2, '0')}:00` },
            titleKey: 'notifications.custom',
          }),
        ),
        ...base.reminders,
      ],
    };
    const count = await rescheduleNotifications({
      prefs: many,
      location: jerusalem,
      restOpts,
      now,
      t,
    });
    expect(count).toBe(MAX_SCHEDULED);
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledTimes(MAX_SCHEDULED);
  });

  it('schedules a long-lead holiday prep reminder from a 7-day plan', async () => {
    // Fri 2026-08-28 in Jerusalem: Sukkot prep (28 days ahead, moved off Shabbat) fires today.
    const early = new Date('2026-08-27T21:00:00Z');
    const prefs: NotificationPrefs = {
      quietHours: null,
      reminders: defaultPrefs().reminders.filter((r) => r.id === 'holidayPrep'),
    };
    const count = await rescheduleNotifications({ prefs, location: jerusalem, restOpts, now: early, t });
    expect(count).toBeGreaterThan(0);
    const dates = mocked.scheduleNotificationAsync.mock.calls.map(
      ([r]) => (r.trigger as { date: Date }).date.getTime(),
    );
    expect(Math.max(...dates)).toBeGreaterThan(early.getTime() + PLAN_DAYS * 86400000);
  });

  it('asks for permission when not yet granted, and schedules nothing if refused', async () => {
    mocked.getPermissionsAsync.mockResolvedValue(granted('denied'));
    mocked.requestPermissionsAsync.mockResolvedValue(granted('denied'));
    const count = await rescheduleNotifications({
      prefs: defaultPrefs(),
      location: jerusalem,
      restOpts,
      now,
      t,
    });
    expect(mocked.requestPermissionsAsync).toHaveBeenCalled();
    expect(count).toBe(0);
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('cancels everything and schedules nothing without a location (no Shabbat window known)', async () => {
    const count = await rescheduleNotifications({
      prefs: defaultPrefs(),
      location: null,
      restOpts,
      now,
      t,
    });
    expect(count).toBe(0);
    expect(mocked.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('does not prompt for permission when every reminder is off', async () => {
    const prefs = defaultPrefs();
    prefs.reminders = prefs.reminders.map((r) => ({ ...r, enabled: false }));
    mocked.getPermissionsAsync.mockResolvedValue(granted('denied'));
    const count = await rescheduleNotifications({ prefs, location: jerusalem, restOpts, now, t });
    expect(count).toBe(0);
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(mocked.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
  });
});

describe('selectScheduled', () => {
  const at = (days: number, id: string) => ({
    id,
    fireAt: new Date(now.getTime() + days * 86400000),
  });

  it('keeps every near-term item before far ones, sorted by time', () => {
    const near = Array.from({ length: 5 }, (_, i) => at(0.5 + i, `n${i}`));
    const far = Array.from({ length: 10 }, (_, i) => at(20 + i, `f${i}`));
    const out = selectScheduled([...far, ...near], now, 8);
    expect(out.map((o) => o.id)).toEqual(['n0', 'n1', 'n2', 'n3', 'n4', 'f0', 'f1', 'f2']);
  });

  it('never drops a near-term item for a far one, even when the cap is tight', () => {
    const near = Array.from({ length: 6 }, (_, i) => at(0.1 * (i + 1), `n${i}`));
    const out = selectScheduled([at(28, 'far'), ...near], now, 6);
    expect(out.map((o) => o.id)).toEqual(['n0', 'n1', 'n2', 'n3', 'n4', 'n5']);
  });
});
