import * as Notifications from 'expo-notifications';

import i18n from '../../i18n';
import { DEFAULT_CUSTOMS, defaultReminderRules, privateReminders, type Entry } from '../../lib/familyPurity';
import type { NotificationPrefs } from '../../lib/notifications';
import { rescheduleNotifications } from '../scheduler';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { DEFAULT: 3 },
  AndroidNotificationVisibility: { SECRET: 3 },
}));

const mocked = jest.mocked(Notifications);

const nyc = { name: 'New York', latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York', israel: false };
const restOpts = { candleLightingMinutes: 18, havdalahMinutes: 50 };
const noPrefs: NotificationPrefs = { reminders: [], quietHours: null };
// Sunday 2027-01-10, 08:00 in New York.
const now = new Date('2027-01-10T13:00:00Z');

// Mikveh night Friday 2027-01-15 (hefsek Friday the 8th, count of 7).
const entry: Entry = {
  id: 'e1',
  createdAt: '2027-01-02T00:00:00.000Z',
  dayOne: '2027-01-02',
  hefsek: '2027-01-08',
  customsSnapshot: DEFAULT_CUSTOMS,
};
const t = (key: string, params?: Record<string, string | number>) => i18n.t(key, { ...params, lng: 'en' });
const rules = defaultReminderRules().map((r) => ({ ...r, enabled: true }));

describe('private reminders through the scheduler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocked.getPermissionsAsync.mockResolvedValue({ status: 'granted', granted: true, canAskAgain: true, expires: 'never' } as never);
    mocked.cancelAllScheduledNotificationsAsync.mockResolvedValue();
    mocked.scheduleNotificationAsync.mockResolvedValue('id');
  });

  it('schedules each one with the same neutral text, empty data and an opaque identifier', async () => {
    const reminders = privateReminders(true, rules, [entry], nyc, restOpts);
    expect(reminders.length).toBeGreaterThan(0);
    const count = await rescheduleNotifications({
      prefs: noPrefs,
      privateReminders: reminders,
      location: nyc,
      restOpts,
      now,
      t,
    });
    expect(count).toBeGreaterThan(0);
    const calls = mocked.scheduleNotificationAsync.mock.calls.map(([arg]) => arg);
    expect(calls).toHaveLength(count);
    for (const call of calls) {
      expect(call.content.title).toBe('Daily Keruv');
      expect(call.content.body).toBe('You have a private reminder.');
      expect(call.content.data).toEqual({});
      expect(call.identifier).toMatch(/^p[a-z0-9]+$/);
      expect(call.trigger).toMatchObject({ channelId: 'private' });
    }
    expect(new Set(calls.map((c) => c.identifier)).size).toBe(calls.length);
  });

  it('never schedules a private reminder inside the Shabbat window', async () => {
    const fridayEvening = rules.map((r) => ({
      ...r,
      at: { type: 'clock' as const, hhmm: '18:00' },
      daysBefore: 0 as const,
    }));
    const reminders = privateReminders(true, fridayEvening, [entry], nyc, restOpts);
    await rescheduleNotifications({ prefs: noPrefs, privateReminders: reminders, location: nyc, restOpts, now, t });
    // Friday 18:00 New York is after candle lighting (about 16:35).
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('with the feature off nothing is scheduled and everything is cancelled', async () => {
    const reminders = privateReminders(false, rules, [entry], nyc, restOpts);
    expect(reminders).toEqual([]);
    const count = await rescheduleNotifications({ prefs: noPrefs, privateReminders: reminders, location: nyc, restOpts, now, t });
    expect(count).toBe(0);
    expect(mocked.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
