import type { SupabaseClient } from '@supabase/supabase-js';

import { createFriendNudgesService } from '../friendNudges';

const ME = 'user-m';

function fakeSupabase(opts: { insertError?: { code?: string; message: string }; rows?: unknown[] } = {}) {
  const insert = jest.fn(async () => ({ error: opts.insertError ?? null }));
  const order = jest.fn(async () => ({ data: opts.rows ?? [], error: null }));
  const gte = jest.fn(() => ({ order }));
  const eqSent = jest.fn(async () => ({ data: [{ recipient: 'user-a' }], error: null }));
  const eq = jest.fn((col: string) => (col === 'recipient' ? { gte } : { eq: eqSent }));
  const select = jest.fn(() => ({ eq }));
  const from = jest.fn(() => ({ insert, select }));
  const auth = {
    getSession: jest.fn(async () => ({ data: { session: { user: { id: ME } } } })),
    signInAnonymously: jest.fn(),
  };
  return { client: { from, auth } as unknown as SupabaseClient, from, insert, select, gte };
}

const deps = (client: SupabaseClient | null, rest = false) => ({
  client,
  isRestNow: () => rest,
  today: () => '2026-09-29',
  newId: () => 'cid-1',
});

describe('friend nudges service', () => {
  it('sends a preset nudge as myself to a friend', async () => {
    const f = fakeSupabase();
    const s = createFriendNudgesService(deps(f.client));
    await expect(s.send('user-a', 'cheer')).resolves.toEqual({ ok: true });
    expect(f.from).toHaveBeenCalledWith('friend_nudges');
    expect(f.insert).toHaveBeenCalledWith({
      sender: ME,
      recipient: 'user-a',
      kind: 'cheer',
      day: '2026-09-29',
      client_id: 'cid-1',
    });
  });

  it('reports the daily limit and other errors', async () => {
    const dup = createFriendNudgesService(deps(fakeSupabase({ insertError: { code: '23505', message: 'dup' } }).client));
    await expect(dup.send('user-a', 'thinking')).resolves.toEqual({ ok: false, error: 'limit' });
    const bad = createFriendNudgesService(deps(fakeSupabase({ insertError: { message: 'boom' } }).client));
    await expect(bad.send('user-a', 'thinking')).resolves.toEqual({ ok: false, error: 'error' });
  });

  it('does nothing without a client and never touches the network in a rest window', async () => {
    await expect(createFriendNudgesService(deps(null)).send('a', 'cheer')).resolves.toEqual({
      ok: false,
      error: 'disabled',
    });
    const f = fakeSupabase();
    const s = createFriendNudgesService(deps(f.client, true));
    await expect(s.send('user-a', 'cheer')).resolves.toEqual({ ok: false, error: 'rest' });
    await expect(s.pull()).resolves.toBeNull();
    await expect(s.sentToday()).resolves.toBeNull();
    expect(f.from).not.toHaveBeenCalled();
  });

  it('pulls recent received nudges, skipping unknown kinds', async () => {
    const f = fakeSupabase({
      rows: [
        { sender: 'user-a', kind: 'together', day: '2026-09-29', created_at: '2026-09-29T08:00:00Z', client_id: 'c1' },
        { sender: 'user-a', kind: 'weird', day: '2026-09-29', created_at: '2026-09-29T09:00:00Z', client_id: 'c2' },
      ],
    });
    const s = createFriendNudgesService(deps(f.client));
    await expect(s.pull()).resolves.toEqual([
      { id: 'c1', sender: 'user-a', kind: 'together', day: '2026-09-29', createdAt: '2026-09-29T08:00:00Z' },
    ]);
    expect(f.gte).toHaveBeenCalledWith('day', '2026-09-27');
  });

  it('lists the friends I nudged today', async () => {
    const s = createFriendNudgesService(deps(fakeSupabase().client));
    await expect(s.sentToday()).resolves.toEqual(['user-a']);
  });
});
