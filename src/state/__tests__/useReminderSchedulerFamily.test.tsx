import { act, renderHook } from '@testing-library/react-native';

import { DEFAULT_CUSTOMS, defaultReminderRules, type Entry } from '../../lib/familyPurity';
import { rescheduleNotifications } from '../../services/scheduler';
import { useFamilyPurity } from '../familyPurity';
import { useSettings } from '../settings';
import { useReminderScheduler } from '../useReminderScheduler';

jest.mock('../../services/scheduler', () => ({
  RECAP_ROUTE: '/recap',
  NOTIFICATION_ROUTES: ['/recap', '/siddur/maariv', '/siddur/havdalah'],
  rescheduleNotifications: jest.fn(() => Promise.resolve(0)),
}));
jest.mock('expo-notifications', () => ({ useLastNotificationResponse: () => null }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'this-device-only',
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

const reschedule = jest.mocked(rescheduleNotifications);
const initialSettings = useSettings.getState();
const initialStore = useFamilyPurity.getState();

const nyc = { name: 'New York', latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York', israel: false };
const entry: Entry = {
  id: 'e1',
  createdAt: '2027-01-02T00:00:00.000Z',
  dayOne: '2027-01-02',
  hefsek: '2027-01-08',
  customsSnapshot: DEFAULT_CUSTOMS,
};

function lastPrivate() {
  const input = reschedule.mock.calls.at(-1)![0];
  return input.privateReminders ?? [];
}

describe('useReminderScheduler and the private helper', () => {
  beforeEach(() => {
    reschedule.mockClear();
    useSettings.setState({ ...initialSettings, location: nyc, familyPurityEnabled: false }, true);
    useFamilyPurity.setState(
      {
        ...initialStore,
        loaded: true,
        entries: [entry],
        reminders: defaultReminderRules().map((r) => ({ ...r, enabled: true })),
      },
      true,
    );
  });

  it('hands over no private reminders while the helper is off, even with stale rules stored', async () => {
    await renderHook(() => useReminderScheduler(true));
    expect(reschedule).toHaveBeenCalled();
    expect(lastPrivate()).toEqual([]);
  });

  it('hands them over when on, and withdraws them again when turned off', async () => {
    await renderHook(() => useReminderScheduler(true));
    await act(async () => useSettings.setState({ familyPurityEnabled: true }));
    expect(lastPrivate().length).toBeGreaterThan(0);
    expect(lastPrivate().every((r) => r.kind === 'private')).toBe(true);

    await act(async () => useSettings.setState({ familyPurityEnabled: false }));
    expect(lastPrivate()).toEqual([]);
  });

  it('withdraws them when all data is deleted', async () => {
    useSettings.setState({ familyPurityEnabled: true });
    await renderHook(() => useReminderScheduler(true));
    expect(lastPrivate().length).toBeGreaterThan(0);
    await act(async () => {
      await useFamilyPurity.getState().deleteAll();
    });
    expect(lastPrivate()).toEqual([]);
  });
});
