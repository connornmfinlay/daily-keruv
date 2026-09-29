import type { SupabaseClient } from '@supabase/supabase-js';

import { createFriendsService, friendError } from '../friends';

const ME = 'user-m';

function fakeSupabase(opts: { rpcError?: string; listError?: boolean; session?: boolean } = {}) {
  const friendships = [
    { user_a: 'user-a', user_b: ME, created_at: '2026-09-01T00:00:00Z' },
    { user_a: ME, user_b: 'user-z', created_at: '2026-09-02T00:00:00Z' },
    { user_a: ME, user_b: 'user-x', created_at: '2026-09-03T00:00:00Z' },
  ];
  const names: Record<string, string> = { 'user-a': 'Shira', 'user-z': 'Avi' };
  const rpc = jest.fn(async (name: string) => {
    if (opts.rpcError) return { data: null, error: { message: opts.rpcError } };
    return { data: name === 'create_friend_invite' ? 'K7M2QX' : 'user-a', error: null };
  });
  const eqB = jest.fn(async () => ({ error: null }));
  const eqA = jest.fn(() => ({ eq: eqB }));
  const del = jest.fn(() => ({ eq: eqA }));
  const from = jest.fn((table: string) => {
    if (table === 'friendships') {
      return {
        select: jest.fn(async () => (opts.listError ? { data: null, error: { message: 'x' } } : { data: friendships, error: null })),
        delete: del,
      };
    }
    return {
      select: () => ({
        in: async (_c: string, ids: string[]) => ({
          data: ids.filter((id) => names[id]).map((user_id) => ({ user_id, display_name: names[user_id] })),
          error: null,
        }),
      }),
    };
  });
  const auth = {
    getSession: jest.fn(async () => ({ data: { session: opts.session === false ? null : { user: { id: ME } } } })),
    signInAnonymously: jest.fn(async () => ({ data: { user: { id: ME } }, error: null })),
  };
  return { client: { rpc, from, auth } as unknown as SupabaseClient, rpc, from, del, eqA, eqB, auth };
}

describe('friends service', () => {
  it('creates an invite code', async () => {
    const fake = fakeSupabase();
    const s = createFriendsService({ client: fake.client, isRestNow: () => false });
    await expect(s.createInvite()).resolves.toEqual({ ok: true, value: 'K7M2QX' });
    expect(fake.rpc).toHaveBeenCalledWith('create_friend_invite');
  });

  it('signs in anonymously when there is no session', async () => {
    const fake = fakeSupabase({ session: false });
    const s = createFriendsService({ client: fake.client, isRestNow: () => false });
    await expect(s.createInvite()).resolves.toEqual({ ok: true, value: 'K7M2QX' });
    expect(fake.auth.signInAnonymously).toHaveBeenCalled();
  });

  it('redeems a normalised code and returns the new friend', async () => {
    const fake = fakeSupabase();
    const s = createFriendsService({ client: fake.client, isRestNow: () => false });
    await expect(s.redeemInvite(' k7m2qx ')).resolves.toEqual({ ok: true, value: 'user-a' });
    expect(fake.rpc).toHaveBeenCalledWith('redeem_friend_invite', { code: 'K7M2QX' });
  });

  it.each([
    ['invalid_or_expired', 'invalid'],
    ['invite_used', 'used'],
    ['self_invite', 'self'],
    ['already_friends', 'alreadyFriends'],
    ['rate_limited', 'rateLimited'],
    ['network down', 'error'],
  ] as const)('maps the server error %s to %s', async (message, key) => {
    const fake = fakeSupabase({ rpcError: message });
    const s = createFriendsService({ client: fake.client, isRestNow: () => false });
    await expect(s.redeemInvite('K7M2QX')).resolves.toEqual({ ok: false, error: key });
    expect(friendError(message)).toBe(key);
  });

  it('lists friends with their names, sorted, unnamed last', async () => {
    const fake = fakeSupabase();
    const s = createFriendsService({ client: fake.client, isRestNow: () => false });
    await expect(s.list()).resolves.toEqual({
      ok: true,
      value: [
        { id: 'user-z', name: 'Avi', since: '2026-09-02T00:00:00Z' },
        { id: 'user-a', name: 'Shira', since: '2026-09-01T00:00:00Z' },
        { id: 'user-x', name: null, since: '2026-09-03T00:00:00Z' },
      ],
    });
  });

  it('reports a failed list', async () => {
    const fake = fakeSupabase({ listError: true });
    const s = createFriendsService({ client: fake.client, isRestNow: () => false });
    await expect(s.list()).resolves.toEqual({ ok: false, error: 'error' });
  });

  it('removes the normalised pair', async () => {
    const fake = fakeSupabase();
    const s = createFriendsService({ client: fake.client, isRestNow: () => false });
    await expect(s.remove('user-a')).resolves.toEqual({ ok: true, value: null });
    expect(fake.eqA).toHaveBeenCalledWith('user_a', 'user-a');
    expect(fake.eqB).toHaveBeenCalledWith('user_b', ME);
  });

  it('uses no network during a rest window, and is disabled without a client', async () => {
    const fake = fakeSupabase();
    const s = createFriendsService({ client: fake.client, isRestNow: () => true });
    await expect(s.createInvite()).resolves.toEqual({ ok: false, error: 'rest' });
    await expect(s.list()).resolves.toEqual({ ok: false, error: 'rest' });
    expect(fake.auth.getSession).not.toHaveBeenCalled();
    expect(fake.from).not.toHaveBeenCalled();
    const off = createFriendsService({ client: null, isRestNow: () => false });
    await expect(off.redeemInvite('K7M2QX')).resolves.toEqual({ ok: false, error: 'disabled' });
  });
});
