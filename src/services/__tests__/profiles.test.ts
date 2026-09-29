import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import { cleanDisplayName, createProfileSync, PROFILE_SYNC_STORAGE_KEY, pullDisplayNames } from '../profiles';

const ME = 'user-me';

function fakeSupabase(opts: { error?: { message: string; code?: string } } = {}) {
  const rows: Record<string, string> = { 'user-partner': 'Dana' };
  const upsert = jest.fn(async (row: { user_id: string; display_name: string }) => {
    if (opts.error) return { error: opts.error };
    rows[row.user_id] = row.display_name;
    return { error: null };
  });
  const inFn = jest.fn(async (_col: string, ids: string[]) => ({
    data: ids.filter((id) => rows[id]).map((user_id) => ({ user_id, display_name: rows[user_id] })),
    error: null,
  }));
  const from = jest.fn(() => ({ upsert, select: () => ({ in: inFn }) }));
  const auth = {
    getSession: jest.fn(async () => ({ data: { session: { user: { id: ME } } } })),
    signInAnonymously: jest.fn(),
  };
  return { client: { from, auth } as unknown as SupabaseClient, rows, upsert, from };
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('profile sync', () => {
  it('upserts the trimmed name as the signed-in user', async () => {
    const fake = fakeSupabase();
    const sync = createProfileSync({ client: fake.client, isRestNow: () => false });
    await expect(sync.setName('  Avi  ')).resolves.toBe('synced');
    expect(fake.upsert).toHaveBeenCalledWith({ user_id: ME, display_name: 'Avi' }, { onConflict: 'user_id' });
    expect(fake.rows[ME]).toBe('Avi');
    expect(JSON.parse((await AsyncStorage.getItem(PROFILE_SYNC_STORAGE_KEY))!).pending).toBeNull();
  });

  it('queues the name during a rest window and sends it after havdalah', async () => {
    const fake = fakeSupabase();
    let rest = true;
    const sync = createProfileSync({ client: fake.client, isRestNow: () => rest });
    await expect(sync.setName('Avi')).resolves.toBe('rest');
    await expect(sync.setName('Avraham')).resolves.toBe('rest');
    expect(fake.from).not.toHaveBeenCalled();
    rest = false;
    await expect(sync.syncNow()).resolves.toBe('synced');
    expect(fake.upsert).toHaveBeenCalledTimes(1);
    expect(fake.rows[ME]).toBe('Avraham');
    await expect(sync.syncNow()).resolves.toBe('idle');
  });

  it('keeps the name queued when offline, and drops one the server rejects', async () => {
    const offline = fakeSupabase({ error: { message: 'offline' } });
    const a = createProfileSync({ client: offline.client, isRestNow: () => false });
    await expect(a.setName('Avi')).resolves.toBe('error');
    expect(JSON.parse((await AsyncStorage.getItem(PROFILE_SYNC_STORAGE_KEY))!).pending).toBe('Avi');

    await AsyncStorage.clear();
    const rejected = fakeSupabase({ error: { message: 'check', code: '23514' } });
    const b = createProfileSync({ client: rejected.client, isRestNow: () => false });
    await b.setName('Avi');
    expect(JSON.parse((await AsyncStorage.getItem(PROFILE_SYNC_STORAGE_KEY))!).pending).toBeNull();
  });

  it('does nothing without a client or with a blank name', async () => {
    await expect(createProfileSync({ client: null, isRestNow: () => false }).setName('Avi')).resolves.toBe('disabled');
    const fake = fakeSupabase();
    await expect(createProfileSync({ client: fake.client, isRestNow: () => false }).setName('   ')).resolves.toBe('idle');
    expect(fake.from).not.toHaveBeenCalled();
  });

  it('pulls the visible names by user id', async () => {
    const fake = fakeSupabase();
    await expect(pullDisplayNames(fake.client, ['user-partner', 'nobody'])).resolves.toEqual({ 'user-partner': 'Dana' });
  });

  it('cuts a name to 40 characters', () => {
    expect(cleanDisplayName('x'.repeat(50))).toHaveLength(40);
  });
});
