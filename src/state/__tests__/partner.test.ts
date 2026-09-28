import type { SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import type { PartnerSync } from '../../services/partnerSync';
import {
  completedToday,
  getPartnerSync,
  setPartnerSyncForTests,
  startPartnerSync,
  startSyncInterval,
  syncPartnerNow,
  usePartner,
} from '../partner';
import { useSettings, type Location } from '../settings';
import { setStreakEventListener, useStreak } from '../streak';

const ME = 'user-me';
const jerusalem: Location = {
  name: 'Jerusalem',
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  israel: true,
};
const initialPartner = usePartner.getState();
const initialSettings = useSettings.getState();
const initialStreak = useStreak.getState();

/** A mocked Supabase client: a linked couple with one partner completion on the server. */
function fakeClient() {
  const members = [
    { user_id: ME, couple_id: 'c1' },
    { user_id: 'user-partner', couple_id: 'c1' },
  ];
  const rows = [
    {
      client_id: 'p1',
      author: 'user-partner',
      kind: 'dayCompleted',
      day: '2026-10-14',
      window_id: null,
      created_at: '2026-10-14T06:00:00.000Z',
      couple_id: 'c1',
    },
  ];
  const from = jest.fn((table: string) => {
    const b = {
      select: () => b,
      eq: () => b,
      gte: () => b,
      order: async () => ({ data: table === 'members' ? members : rows, error: null }),
      upsert: async () => ({ error: null }),
    };
    return b;
  });
  const auth = { getSession: async () => ({ data: { session: { user: { id: ME } } } }) };
  return { client: { auth, from } as unknown as SupabaseClient, from };
}

beforeEach(() => {
  setPartnerSyncForTests(undefined);
  setStreakEventListener(null);
  usePartner.setState(initialPartner, true);
  useSettings.setState(initialSettings, true);
  useStreak.setState(initialStreak, true);
});

afterEach(() => jest.useRealTimers());

describe('partner state', () => {
  it('is solo (disabled) without Supabase config', async () => {
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    expect(startPartnerSync()).toBeNull();
    expect(getPartnerSync()).toBeNull();
    expect(await syncPartnerNow()).toBe('disabled');
  });

  it('wires sync at start: records completions and stores what the sync learned', async () => {
    const { client } = fakeClient();
    useSettings.setState({ location: jerusalem });
    const sync = startPartnerSync(client);
    expect(getPartnerSync()).toBe(sync);
    useStreak.getState().dispatch({ type: 'dayCompleted', day: '2026-10-15', by: 'me' });
    expect(await syncPartnerNow()).toBe('synced');
    expect(usePartner.getState()).toMatchObject({
      paired: true,
      myLastDay: '2026-10-15',
      partnerLastDay: '2026-10-14',
    });
    expect(usePartner.getState().syncedAt).not.toBeNull();
  });

  it('makes no network calls during a rest window', async () => {
    const { client, from } = fakeClient();
    jest.useFakeTimers({ now: new Date('2026-11-07T09:00:00Z'), doNotFake: ['setImmediate', 'nextTick'] });
    useSettings.setState({ location: jerusalem }); // Shabbat noon in Jerusalem
    startPartnerSync(client);
    expect(await syncPartnerNow()).toBe('rest');
    expect(from).not.toHaveBeenCalled();
  });

  it('syncs on an interval only while in the foreground', () => {
    jest.useFakeTimers();
    const syncNow = jest.fn(async () => 'synced' as const);
    setPartnerSyncForTests({ syncNow } as unknown as PartnerSync);
    // The react-native jest mock makes currentState a function; set plain values here.
    const app = AppState as unknown as { currentState: unknown };
    const original = app.currentState;
    app.currentState = 'active';
    const stop = startSyncInterval(1000);
    jest.advanceTimersByTime(2000);
    expect(syncNow).toHaveBeenCalledTimes(2);
    app.currentState = 'background';
    jest.advanceTimersByTime(1000);
    expect(syncNow).toHaveBeenCalledTimes(2);
    stop();
    app.currentState = original;
  });

  it('works out who completed today', () => {
    const today = '2026-10-15';
    expect(completedToday({ myLastDay: today, partnerLastDay: '2026-10-14' }, today)).toEqual({
      me: true,
      partner: false,
    });
    expect(completedToday({ myLastDay: null, partnerLastDay: today }, today)).toEqual({
      me: false,
      partner: true,
    });
  });
});
