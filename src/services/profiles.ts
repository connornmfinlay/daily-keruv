/**
 * Display names, through Supabase (`profiles`). The user's own name is kept on-device and
 * upserted to their profile row so the partner sees it. A changed name waits in a persisted
 * slot (the latest name wins) and is sent by `syncNow()`; never during a rest window, so a name
 * set just before Shabbat goes after havdalah. A no-op without env config.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

export const PROFILE_SYNC_STORAGE_KEY = 'daily-keruv/profile-sync';
/** The server's limit on a trimmed name. */
export const DISPLAY_NAME_MAX = 40;
// Postgres errors that re-sending the same name can never fix (check, not-null, too long).
const REJECTED_CODES = new Set(['23514', '23502', '22001']);

export type ProfileStatus = 'disabled' | 'rest' | 'idle' | 'synced' | 'error';

type StorageLike = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

type Persisted = { pending: string | null };

export type ProfileSyncDeps = {
  /** null disables sync (no env config). */
  client: SupabaseClient | null;
  /** True during a Shabbat / Yom Tov window: then no network at all. */
  isRestNow: () => boolean;
  storage?: StorageLike;
};

export type ProfileSync = {
  /** Queue this user's name and try to send it (it waits during a rest window). */
  setName: (name: string) => Promise<ProfileStatus>;
  /** Send a queued name, if any. */
  syncNow: () => Promise<ProfileStatus>;
};

/** A name as stored: trimmed and cut to the server's limit ('' when blank). */
export function cleanDisplayName(name: string): string {
  return Array.from(name.trim()).slice(0, DISPLAY_NAME_MAX).join('').trim();
}

/**
 * The display names of these users that the caller may see (RLS: themselves and their couple).
 * Returns null on failure so the caller keeps what it had.
 */
export async function pullDisplayNames(
  client: SupabaseClient,
  userIds: readonly string[],
): Promise<Record<string, string> | null> {
  if (userIds.length === 0) return {};
  try {
    const res = await client.from('profiles').select('user_id, display_name').in('user_id', [...userIds]);
    if (res.error) return null;
    const names: Record<string, string> = {};
    for (const r of (res.data ?? []) as { user_id: string; display_name: string }[]) {
      names[r.user_id] = r.display_name;
    }
    return names;
  } catch {
    return null;
  }
}

export function createProfileSync(deps: ProfileSyncDeps): ProfileSync {
  const storage = deps.storage ?? AsyncStorage;
  let queue: Promise<unknown> = Promise.resolve();

  function serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = queue.then(fn, fn);
    queue = run.catch(() => undefined);
    return run;
  }

  async function load(): Promise<Persisted> {
    const raw = await storage.getItem(PROFILE_SYNC_STORAGE_KEY);
    return raw ? { pending: null, ...(JSON.parse(raw) as Partial<Persisted>) } : { pending: null };
  }

  const save = (p: Persisted) => storage.setItem(PROFILE_SYNC_STORAGE_KEY, JSON.stringify(p));

  async function userId(client: SupabaseClient): Promise<string | null> {
    const { data } = await client.auth.getSession();
    if (data.session) return data.session.user.id;
    const signIn = await client.auth.signInAnonymously();
    return signIn.error ? null : (signIn.data.user?.id ?? null);
  }

  function syncNow(): Promise<ProfileStatus> {
    return serial(async () => {
      const client = deps.client;
      if (!client) return 'disabled';
      if (deps.isRestNow()) return 'rest';
      try {
        const state = await load();
        if (state.pending === null) return 'idle';
        const uid = await userId(client);
        if (!uid) return 'error';
        const up = await client
          .from('profiles')
          .upsert({ user_id: uid, display_name: state.pending }, { onConflict: 'user_id' });
        if (up.error && !REJECTED_CODES.has(up.error.code ?? '')) return 'error';
        await save({ pending: null });
        return up.error ? 'error' : 'synced';
      } catch {
        return 'error';
      }
    });
  }

  async function setName(name: string): Promise<ProfileStatus> {
    const clean = cleanDisplayName(name);
    // The server has no "no name": a blank name is simply not sent.
    if (!deps.client || !clean) return deps.client ? 'idle' : 'disabled';
    await serial(() => save({ pending: clean }));
    return syncNow();
  }

  return { setName, syncNow };
}
