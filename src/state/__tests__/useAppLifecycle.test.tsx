import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { startSyncInterval, syncPartnerNow } from '../partner';
import { refreshFriends } from '../friends';
import { syncProgressNow } from '../progressShare';
import { useSettings, type Location } from '../settings';
import { useStreak } from '../streak';
import { useAppLifecycle } from '../useAppLifecycle';

const mockStopInterval = jest.fn();
jest.mock('../partner', () => ({
  syncPartnerNow: jest.fn(async () => 'synced'),
  startSyncInterval: jest.fn(() => mockStopInterval),
}));
jest.mock('../friends', () => ({ refreshFriends: jest.fn(async () => ({ ok: true, value: [] })) }));
jest.mock('../progressShare', () => ({
  syncProgressNow: jest.fn(async () => 'ok'),
  startProgressPush: jest.fn(() => () => {}),
}));

const jerusalem: Location = {
  name: 'Jerusalem',
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  israel: true,
};
const initialSettings = useSettings.getState();
const initialStreak = useStreak.getState();

let onChange: ((state: AppStateStatus) => void) | null = null;

beforeEach(async () => {
  jest.clearAllMocks();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, fn) => {
    onChange = fn as (state: AppStateStatus) => void;
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
  useSettings.setState({ ...initialSettings, location: jerusalem }, true);
  useStreak.setState(initialStreak, true);
  await useSettings.persist.rehydrate();
  await useStreak.persist.rehydrate();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('useAppLifecycle partner sync triggers', () => {
  it('syncs on open and on returning to the foreground, with a light interval', async () => {
    jest.useFakeTimers({ now: new Date('2026-11-04T09:00:00Z'), doNotFake: ['setImmediate', 'nextTick'] });
    useSettings.setState({ location: jerusalem });
    await renderHook(() => useAppLifecycle());
    await waitFor(() => expect(syncPartnerNow).toHaveBeenCalledTimes(1));
    expect(startSyncInterval).toHaveBeenCalled();
    await act(async () => onChange?.('active'));
    expect(syncPartnerNow).toHaveBeenCalledTimes(2);
  });

  it('pushes my progress and pulls friends’ progress on open, not during a rest window', async () => {
    jest.useFakeTimers({ now: new Date('2026-11-04T09:00:00Z'), doNotFake: ['setImmediate', 'nextTick'] });
    await renderHook(() => useAppLifecycle());
    await waitFor(() => expect(syncProgressNow).toHaveBeenCalledTimes(1));
    expect(refreshFriends).toHaveBeenCalledTimes(1);
    jest.useFakeTimers({ now: new Date('2026-11-07T09:00:00Z'), doNotFake: ['setImmediate', 'nextTick'] });
    jest.mocked(syncProgressNow).mockClear();
    jest.mocked(refreshFriends).mockClear();
    await renderHook(() => useAppLifecycle());
    expect(syncProgressNow).not.toHaveBeenCalled();
    expect(refreshFriends).not.toHaveBeenCalled();
  });

  it('never syncs during a rest window', async () => {
    jest.useFakeTimers({ now: new Date('2026-11-07T09:00:00Z'), doNotFake: ['setImmediate', 'nextTick'] });
    useSettings.setState({ location: jerusalem });
    const { result } = await renderHook(() => useAppLifecycle());
    await waitFor(() => expect(result.current).not.toBeNull());
    await act(async () => onChange?.('active'));
    expect(syncPartnerNow).not.toHaveBeenCalled();
    // Any interval started before the window was known has been stopped.
    expect(mockStopInterval).toHaveBeenCalledTimes(jest.mocked(startSyncInterval).mock.calls.length);
  });
});
