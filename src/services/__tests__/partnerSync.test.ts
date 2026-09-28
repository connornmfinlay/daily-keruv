import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import type { StreakState } from '../../lib/streak';
import type { SyncCalendar } from '../../lib/streakSync';
import { setStreakEventListener, useStreak } from '../../state/streak';
import {
  connectStreakSync,
  createPartnerSync,
  supabaseFromEnv,
  SYNC_STORAGE_KEY,
  type PartnerSyncDeps,
} from '../partnerSync';

const ME = 'user-me';
const PARTNER = 'user-partner';
const COUPLE = 'couple-1';
const SHABBAT_ID = '2026-10-16-shabbat';

type Row = {
  couple_id: string;
  author: string;
  kind: string;
  day: string | null;
  window_id: string | null;
  client_id: string;
  created_at: string;
};

/** In-memory stand-in for the Supabase client: just the calls partnerSync makes. */
function fakeSupabase(opts: { members?: string[]; pushError?: boolean; session?: boolean } = {}) {
  const rows: Row[] = [];
  const members = (opts.members ?? [ME, PARTNER]).map((user_id) => ({ user_id, couple_id: COUPLE }));
  let clock = Date.parse('2026-10-18T08:00:00Z');
  const gteCalls: string[] = [];
  const auth = {
    getSession: jest.fn(async () => ({
      data: { session: opts.session === false ? null : { user: { id: ME } } },
    })),
    signInAnonymously: jest.fn(async () => ({ data: { user: { id: ME } }, error: null })),
  };
  const insert = (r: Omit<Row, 'created_at'>) => {
    if (rows.some((x) => x.client_id === r.client_id)) return;
    rows.push({ ...r, created_at: new Date((clock += 1000)).toISOString() });
  };
  const from = jest.fn((table: string) => {
    const filters: ((r: Row) => boolean)[] = [];
    const b = {
      select: () => b,
      eq: (col: keyof Row, v: string) => (filters.push((r) => r[col] === v), b),
      gte: (col: keyof Row, v: string) => {
        gteCalls.push(v);
        filters.push((r) => (r[col] as string) >= v);
        return b;
      },
      order: async () => {
        if (table === 'members') return { data: members, error: null };
        return { data: rows.filter((r) => filters.every((f) => f(r))), error: null };
      },
      upsert: async (list: Omit<Row, 'created_at'>[]) => {
        if (opts.pushError) return { error: { message: 'offline' } };
        list.forEach(insert);
        return { error: null };
      },
    };
    return b;
  });
  const client = { auth, from } as unknown as SupabaseClient;
  return { client, auth, from, rows, insert, gteCalls };
}

const partnerRow = (kind: string, day: string | null, windowId: string | null, id: string) => ({
  couple_id: COUPLE,
  author: PARTNER,
  kind,
  day,
  window_id: windowId,
  client_id: id,
});

function calendar(today: string, ended: string[] = []): (from: string) => SyncCalendar {
  return () => ({ today, endedRestWindowIds: ended, restDays: new Set(['2026-10-17']) });
}

function setup(overrides: Partial<PartnerSyncDeps> & { fake?: ReturnType<typeof fakeSupabase> }) {
  const fake = overrides.fake ?? fakeSupabase();
  const applied: StreakState[] = [];
  let n = 0;
  const sync = createPartnerSync({
    client: fake.client,
    isRestNow: () => false,
    calendar: calendar('2026-10-14'),
    apply: (s) => applied.push(s),
    newId: () => `local-${++n}`,
    now: () => new Date('2026-10-14T09:00:00Z'),
    ...overrides,
  });
  return { sync, fake, applied };
}

async function outbox() {
  const raw = await AsyncStorage.getItem(SYNC_STORAGE_KEY);
  return raw ? JSON.parse(raw).outbox : [];
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('partnerSync', () => {
  it('is a no-op without a client (solo mode)', async () => {
    const { sync, applied } = setup({ client: null });
    await sync.record({ type: 'dayCompleted', day: '2026-10-14', by: 'me' });
    expect(await sync.syncNow()).toBe('disabled');
    expect(await AsyncStorage.getItem(SYNC_STORAGE_KEY)).toBeNull();
    expect(applied).toEqual([]);
  });

  it('queues events during a rest window and makes no network calls', async () => {
    const { sync, fake } = setup({ isRestNow: () => true });
    await sync.record({ type: 'appOpenedDuringRest', windowId: SHABBAT_ID, by: 'me' });
    expect(await sync.syncNow()).toBe('rest');
    expect(fake.from).not.toHaveBeenCalled();
    expect(fake.auth.getSession).not.toHaveBeenCalled();
    expect(await outbox()).toEqual([
      expect.objectContaining({ kind: 'appOpenedDuringRest', windowId: SHABBAT_ID, clientId: 'local-1' }),
    ]);
  });

  it('only queues this device’s synced event kinds', async () => {
    const { sync } = setup({});
    await sync.record({ type: 'dayCompleted', day: '2026-10-14', by: 'partner' });
    await sync.record({ type: 'dayRolled', today: '2026-10-14' });
    await sync.record({ type: 'restWindowEnded', windowId: SHABBAT_ID });
    expect(await outbox()).toEqual([]);
  });

  it.each([
    ['not in a couple', []],
    ['waiting for the partner to join', [ME]],
  ])('keeps the outbox while unpaired (%s)', async (_label, members) => {
    const { sync, fake, applied } = setup({ fake: fakeSupabase({ members, session: false }) });
    await sync.record({ type: 'dayCompleted', day: '2026-10-14', by: 'me' });
    expect(await sync.syncNow()).toBe('unpaired');
    expect(fake.auth.signInAnonymously).toHaveBeenCalled();
    expect(await outbox()).toHaveLength(1);
    expect(fake.rows).toEqual([]);
    expect(applied).toEqual([]);
  });

  it('pushes the outbox, pulls the partner’s events and applies the joint streak', async () => {
    const fake = fakeSupabase();
    fake.insert(partnerRow('dayCompleted', '2026-10-13', null, 'p1'));
    const { sync, applied } = setup({ fake });
    await sync.record({ type: 'dayCompleted', day: '2026-10-12', by: 'me' });
    await sync.record({ type: 'dayCompleted', day: '2026-10-14', by: 'me' });

    expect(await sync.syncNow()).toBe('synced');
    expect(fake.rows.filter((r) => r.author === ME)).toEqual([
      expect.objectContaining({ couple_id: COUPLE, kind: 'dayCompleted', day: '2026-10-12', client_id: 'local-1' }),
      expect.objectContaining({ couple_id: COUPLE, kind: 'dayCompleted', day: '2026-10-14', client_id: 'local-2' }),
    ]);
    expect(await outbox()).toEqual([]);
    expect(applied.at(-1)).toMatchObject({ current: 3, lastCountedDay: '2026-10-14' });
  });

  it('applies a partner’s Shabbat open synced after havdalah', async () => {
    const fake = fakeSupabase();
    const { sync, applied } = setup({ fake, calendar: calendar('2026-10-18', [SHABBAT_ID]) });
    await sync.record({ type: 'dayCompleted', day: '2026-10-15', by: 'me' });
    await sync.record({ type: 'dayCompleted', day: '2026-10-16', by: 'me' });
    await sync.syncNow();
    expect(applied.at(-1)).toMatchObject({ current: 2, shabbatotKept: 1 });

    fake.insert(partnerRow('appOpenedDuringRest', null, SHABBAT_ID, 'p-open'));
    await sync.syncNow();
    expect(applied.at(-1)).toMatchObject({
      current: 0,
      shabbatotKept: 0,
      brokenOnRestWindowIds: [SHABBAT_ID],
    });
  });

  it('pulls only since the last cursor (with a small overlap)', async () => {
    const fake = fakeSupabase();
    fake.insert(partnerRow('dayCompleted', '2026-10-13', null, 'p1'));
    const { sync } = setup({ fake });
    await sync.syncNow();
    expect(fake.gteCalls).toEqual([]);
    await sync.syncNow();
    const cursor = fake.rows[0].created_at;
    expect(fake.gteCalls).toEqual([new Date(Date.parse(cursor) - 5 * 60 * 1000).toISOString()]);
  });

  it('keeps the outbox when the push fails', async () => {
    const { sync, applied } = setup({ fake: fakeSupabase({ pushError: true }) });
    await sync.record({ type: 'dayCompleted', day: '2026-10-14', by: 'me' });
    expect(await sync.syncNow()).toBe('error');
    expect(await outbox()).toHaveLength(1);
    expect(applied).toEqual([]);
  });
});

describe('connectStreakSync', () => {
  afterEach(() => setStreakEventListener(null));

  it('returns null without env config', () => {
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    expect(supabaseFromEnv()).toBeNull();
    expect(connectStreakSync({ isRestNow: () => false, calendar: () => null })).toBeNull();
  });

  it('queues dispatched events and applies the rebuild to the store', async () => {
    const fake = fakeSupabase();
    fake.insert(partnerRow('dayCompleted', '2026-10-13', null, 'p1'));
    const sync = connectStreakSync({
      client: fake.client,
      isRestNow: () => false,
      calendar: calendar('2026-10-14'),
    });
    useStreak.getState().dispatch({ type: 'dayCompleted', day: '2026-10-14', by: 'me' });
    expect(await sync?.syncNow()).toBe('synced');
    expect(fake.rows.map((r) => r.day)).toEqual(['2026-10-13', '2026-10-14']);
    expect(useStreak.getState().current).toBe(2);
  });
});
