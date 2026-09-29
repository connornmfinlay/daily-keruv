import type { SupabaseClient } from '@supabase/supabase-js';

import { createProgressShareService } from '../progressShare';

const ME = 'user-m';

function fakeSupabase(opts: { error?: boolean } = {}) {
  const upsert = jest.fn(async () => ({ error: opts.error ? { message: 'x' } : null }));
  const eq = jest.fn(async () => ({ error: opts.error ? { message: 'x' } : null }));
  const del = jest.fn(() => ({ eq }));
  const inFn = jest.fn(async (_c: string, ids: string[]) => ({
    data: [
      { user_id: 'user-a', streak: 12, level: 3, xp: 500, shabbatot: 4, updated_at: '2026-09-28T10:00:00Z' },
      { user_id: 'stranger', streak: 1, level: 1, xp: 0, shabbatot: 0, updated_at: '2026-09-28T10:00:00Z' },
    ].filter(() => ids.length > 0),
    error: opts.error ? { message: 'x' } : null,
  }));
  const from = jest.fn(() => ({ upsert, delete: del, select: () => ({ in: inFn }) }));
  const auth = {
    getSession: jest.fn(async () => ({ data: { session: { user: { id: ME } } } })),
    signInAnonymously: jest.fn(),
  };
  return { client: { from, auth } as unknown as SupabaseClient, from, upsert, del, eq, inFn };
}

const SUMMARY = { streak: 5, level: 2, xp: 120, shabbatot: 3 };

describe('progress share service', () => {
  it('pushes only the five numbers for the signed-in user', async () => {
    const f = fakeSupabase();
    const s = createProgressShareService({ client: f.client, isRestNow: () => false });
    await expect(s.push(SUMMARY)).resolves.toBe('ok');
    expect(f.from).toHaveBeenCalledWith('progress_summaries');
    expect(f.upsert).toHaveBeenCalledWith({ user_id: ME, ...SUMMARY, updated_at: expect.any(String) });
  });

  it('deletes the own row when sharing is turned off', async () => {
    const f = fakeSupabase();
    const s = createProgressShareService({ client: f.client, isRestNow: () => false });
    await expect(s.remove()).resolves.toBe('ok');
    expect(f.eq).toHaveBeenCalledWith('user_id', ME);
  });

  it('pulls friends by id and ignores other rows', async () => {
    const f = fakeSupabase();
    const s = createProgressShareService({ client: f.client, isRestNow: () => false });
    const res = await s.pull(['user-a']);
    expect(res.status).toBe('ok');
    expect(Object.keys(res.value)).toEqual(['user-a']);
    expect(res.value['user-a']).toMatchObject({ streak: 12, level: 3, xp: 500 });
  });

  it('makes no network call during a rest window', async () => {
    const f = fakeSupabase();
    const s = createProgressShareService({ client: f.client, isRestNow: () => true });
    await expect(s.push(SUMMARY)).resolves.toBe('rest');
    await expect(s.remove()).resolves.toBe('rest');
    expect((await s.pull(['user-a'])).status).toBe('rest');
    expect(f.from).not.toHaveBeenCalled();
    expect(f.client.auth.getSession).not.toHaveBeenCalled();
  });

  it('is disabled without a client and reports server errors', async () => {
    const off = createProgressShareService({ client: null, isRestNow: () => false });
    await expect(off.push(SUMMARY)).resolves.toBe('disabled');
    const f = fakeSupabase({ error: true });
    const s = createProgressShareService({ client: f.client, isRestNow: () => false });
    await expect(s.push(SUMMARY)).resolves.toBe('error');
    expect((await s.pull(['user-a'])).status).toBe('error');
  });
});
