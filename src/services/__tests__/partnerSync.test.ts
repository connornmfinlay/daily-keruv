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
function fakeSupabase(
  opts: {
    members?: string[];
    pushError?: boolean;
    session?: boolean;
    rpcError?: string;
    names?: Record<string, string>;
    namesError?: boolean;
  } = {},
) {
  const rows: Row[] = [];
  const nudgeRows: Record<string, unknown>[] = [];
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
      in: async (_col: string, ids: string[]) => {
        if (opts.namesError) return { data: null, error: { message: 'offline' } };
        const names = opts.names ?? {};
        return { data: ids.filter((id) => names[id]).map((user_id) => ({ user_id, display_name: names[user_id] })), error: null };
      },
      eq: (col: keyof Row, v: string) => (filters.push((r) => r[col] === v), b),
      gte: (col: keyof Row, v: string) => {
        if (table === 'streak_events') gteCalls.push(v);
        filters.push((r) => (r[col] as string) >= v);
        return b;
      },
      order: async () => {
        if (table === 'members') return { data: members, error: null };
        if (table === 'nudges') return { data: nudgeRows.filter((r) => filters.every((f) => f(r as unknown as Row))), error: null };
        return { data: rows.filter((r) => filters.every((f) => f(r))), error: null };
      },
      insert: async (row: Record<string, unknown>) => {
        if (nudgeRows.some((r) => r.sender === row.sender && r.day === row.day)) {
          return { error: { message: 'duplicate', code: '23505' } };
        }
        nudgeRows.push({ ...row, created_at: new Date((clock += 1000)).toISOString() });
        return { error: null };
      },
      upsert: async (list: Omit<Row, 'created_at'>[]) => {
        if (opts.pushError) return { error: { message: 'offline' } };
        list.forEach(insert);
        return { error: null };
      },
    };
    return b;
  });
  const rpc = jest.fn(async (fn: string, _args?: Record<string, unknown>) => {
    if (opts.rpcError) return { data: null, error: { message: opts.rpcError } };
    if (fn === 'create_invite') return { data: 'K7M2QX', error: null };
    if (fn === 'leave_couple') members.splice(0);
    return { data: null, error: null };
  });
  const client = { auth, from, rpc } as unknown as SupabaseClient;
  return { client, auth, from, rpc, rows, nudgeRows, insert, gteCalls, members };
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

describe('partnerSync info and pairing', () => {
  it('reports who completed which day after a sync', async () => {
    const fake = fakeSupabase();
    fake.insert(partnerRow('dayCompleted', '2026-10-13', null, 'p1'));
    const info = jest.fn();
    const { sync } = setup({ fake, onInfo: info });
    await sync.record({ type: 'dayCompleted', day: '2026-10-14', by: 'me' });
    expect(info).toHaveBeenLastCalledWith({ myLastDay: '2026-10-14' });
    await sync.syncNow();
    expect(info).toHaveBeenLastCalledWith({
      paired: true,
      myLastDay: '2026-10-14',
      partnerLastDay: '2026-10-13',
      syncedAt: '2026-10-14T09:00:00.000Z',
      nudge: null,
      lastNudgeDay: null,
      partnerName: null,
      partnerId: PARTNER,
    });
  });

  it('pulls the partner’s display name with the members list', async () => {
    const info = jest.fn();
    const { sync, fake } = setup({ fake: fakeSupabase({ names: { [PARTNER]: 'Dana', [ME]: 'Avi' } }), onInfo: info });
    await sync.syncNow();
    expect(info).toHaveBeenLastCalledWith(expect.objectContaining({ paired: true, partnerName: 'Dana' }));
    expect(fake.from).toHaveBeenCalledWith('profiles');
  });

  it('keeps the cached name when pulling names fails', async () => {
    const info = jest.fn();
    const { sync } = setup({ fake: fakeSupabase({ namesError: true }), onInfo: info });
    await sync.syncNow();
    expect(info.mock.lastCall?.[0]).not.toHaveProperty('partnerName');
  });

  it('reports unpaired while waiting for the partner', async () => {
    const info = jest.fn();
    const { sync } = setup({ fake: fakeSupabase({ members: [ME] }), onInfo: info });
    await sync.syncNow();
    expect(info).toHaveBeenLastCalledWith({
      paired: false,
      partnerLastDay: null,
      nudge: null,
      partnerName: null,
      partnerId: null,
    });
  });

  it('creates an invite code', async () => {
    const { sync, fake } = setup({});
    expect(await sync.createInvite()).toEqual({ ok: true, value: 'K7M2QX' });
    expect(fake.rpc).toHaveBeenCalledWith('create_invite');
  });

  it('redeems a code (trimmed, upper-cased) and then syncs', async () => {
    const { sync, fake } = setup({});
    expect(await sync.redeemInvite(' k7m2qx ')).toEqual({ ok: true, value: null });
    expect(fake.rpc).toHaveBeenCalledWith('redeem_invite', { code: 'K7M2QX' });
    expect(fake.from).toHaveBeenCalledWith('members');
  });

  it.each([
    ['invalid_or_expired', 'invalid'],
    ['couple_full', 'full'],
    ['already_paired', 'alreadyPaired'],
    ['boom', 'error'],
  ])('maps the server error %s to %s', async (message, error) => {
    const { sync } = setup({ fake: fakeSupabase({ rpcError: message }) });
    expect(await sync.redeemInvite('K7M2QX')).toEqual({ ok: false, error });
  });

  it('makes no pairing calls during a rest window or without config', async () => {
    const { sync, fake } = setup({ isRestNow: () => true });
    expect(await sync.createInvite()).toEqual({ ok: false, error: 'rest' });
    expect(fake.rpc).not.toHaveBeenCalled();
    const solo = setup({ client: null });
    expect(await solo.sync.unlink()).toEqual({ ok: false, error: 'disabled' });
  });

  it('unlinks: forgets the couple log, keeps the outbox and reports unpaired', async () => {
    const fake = fakeSupabase();
    fake.insert(partnerRow('dayCompleted', '2026-10-13', null, 'p1'));
    const info = jest.fn();
    const { sync } = setup({ fake, onInfo: info });
    await sync.syncNow();
    await sync.record({ type: 'dayCompleted', day: '2026-10-14', by: 'me' });
    expect(await sync.unlink()).toEqual({ ok: true, value: null });
    expect(fake.rpc).toHaveBeenCalledWith('leave_couple');
    expect(info).toHaveBeenLastCalledWith({ paired: false, partnerLastDay: null, nudge: null, partnerName: null, partnerId: null });
    const stored = JSON.parse((await AsyncStorage.getItem(SYNC_STORAGE_KEY)) ?? '{}');
    expect(stored).toMatchObject({ log: [], cursor: null });
    expect(stored.outbox).toHaveLength(1);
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

describe('partnerSync nudges', () => {
  const nudgeFrom = (day: string, id: string, sender = PARTNER) => ({
    couple_id: COUPLE,
    sender,
    kind: 'cheer',
    day,
    client_id: id,
    created_at: '2026-10-14T07:00:00Z',
  });

  it('sends one nudge a day: the second is refused without touching the network', async () => {
    const { sync, fake } = setup({ today: () => '2026-10-14' });
    expect(await sync.sendNudge('cheer')).toEqual({ ok: true });
    expect(fake.nudgeRows).toEqual([
      expect.objectContaining({ couple_id: COUPLE, sender: ME, kind: 'cheer', day: '2026-10-14' }),
    ]);
    const calls = fake.from.mock.calls.length;
    expect(await sync.sendNudge('thinking')).toEqual({ ok: false, error: 'limit' });
    expect(fake.from.mock.calls.length).toBe(calls);
  });

  it('treats a server-side unique violation as the daily limit', async () => {
    const fake = fakeSupabase();
    fake.nudgeRows.push(nudgeFrom('2026-10-14', 'x', ME));
    const { sync } = setup({ fake, today: () => '2026-10-14' });
    expect(await sync.sendNudge('cheer')).toEqual({ ok: false, error: 'limit' });
  });

  it('cannot send during a rest window or when turned off, and makes no network calls', async () => {
    const rest = setup({ isRestNow: () => true });
    expect(await rest.sync.sendNudge('cheer')).toEqual({ ok: false, error: 'rest' });
    expect(rest.fake.from).not.toHaveBeenCalled();
    const off = setup({ nudgesEnabled: () => false });
    expect(await off.sync.sendNudge('cheer')).toEqual({ ok: false, error: 'off' });
    expect(off.fake.from).not.toHaveBeenCalled();
  });

  it('does not send before a partner has joined', async () => {
    const { sync, fake } = setup({ fake: fakeSupabase({ members: [ME] }) });
    expect(await sync.sendNudge('cheer')).toEqual({ ok: false, error: 'unpaired' });
    expect(fake.nudgeRows).toEqual([]);
  });

  it('delivers a partner nudge on sync, once, and never one of my own', async () => {
    const fake = fakeSupabase();
    fake.nudgeRows.push(nudgeFrom('2026-10-14', 'n1'), nudgeFrom('2026-10-14', 'n0', ME));
    const infos: Record<string, unknown>[] = [];
    const { sync } = setup({ fake, today: () => '2026-10-14', onInfo: (i) => infos.push(i) });
    expect(await sync.syncNow()).toBe('synced');
    expect(infos[infos.length - 1]).toMatchObject({ nudge: { id: 'n1', kind: 'cheer', day: '2026-10-14' } });
    await sync.dismissNudge('n1');
    expect(infos[infos.length - 1]).toEqual({ nudge: null });
    await sync.syncNow();
    expect(infos[infos.length - 1]).toMatchObject({ nudge: null });
  });

  it('holds pending nudges during a rest window and delivers them after havdalah', async () => {
    const fake = fakeSupabase();
    fake.nudgeRows.push(nudgeFrom('2026-10-16', 'n1'));
    const infos: Record<string, unknown>[] = [];
    let rest = true;
    const { sync } = setup({
      fake,
      isRestNow: () => rest,
      today: () => '2026-10-18',
      onInfo: (i) => infos.push(i),
    });
    expect(await sync.syncNow()).toBe('rest');
    expect(infos).toEqual([]);
    rest = false;
    await sync.syncNow();
    expect(infos[infos.length - 1]).toMatchObject({ nudge: { id: 'n1' } });
  });

  it('ignores partner nudges when turned off', async () => {
    const fake = fakeSupabase();
    fake.nudgeRows.push(nudgeFrom('2026-10-14', 'n1'));
    const infos: Record<string, unknown>[] = [];
    const { sync } = setup({ fake, today: () => '2026-10-14', nudgesEnabled: () => false, onInfo: (i) => infos.push(i) });
    await sync.syncNow();
    expect(infos[infos.length - 1]).toMatchObject({ nudge: null });
  });
});
