/**
 * Joint streak sync with Supabase. This device's streak events go into a persisted outbox;
 * `syncNow()` pushes the outbox, pulls the couple's log since the last cursor and rebuilds
 * the joint streak. No network during rest windows; a no-op without env config (solo mode).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { StreakEvent, StreakState } from '../lib/streak';
import {
  earliestDay,
  mergeLogs,
  rebuildStreak,
  type SyncCalendar,
  type SyncEvent,
  type SyncKind,
} from '../lib/streakSync';
import { setStreakEventListener, useStreak } from '../state/streak';

export const SYNC_STORAGE_KEY = 'daily-keruv/partner-sync';
// Re-read a little before the cursor so rows committed late with an earlier created_at
// are not missed; duplicates are dropped by clientId when merging.
const CURSOR_OVERLAP_MS = 5 * 60 * 1000;

export type SyncStatus = 'disabled' | 'rest' | 'unpaired' | 'synced' | 'error';

type StorageLike = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

type Persisted = {
  /** Local events not yet pushed. */
  outbox: SyncEvent[];
  /** Every event known to be on the server (both partners). */
  log: SyncEvent[];
  /** Largest created_at pulled so far. */
  cursor: string | null;
};

type Row = {
  client_id: string;
  author: string;
  kind: SyncKind;
  day: string | null;
  window_id: string | null;
  created_at: string;
};

export type PartnerSyncDeps = {
  /** null disables sync (no env config): the app works solo. */
  client: SupabaseClient | null;
  /** True during a Shabbat / Yom Tov window: then no network at all. */
  isRestNow: () => boolean;
  /** Local calendar context for replaying a log that starts on `fromDay`; null if unknown. */
  calendar: (fromDay: string) => SyncCalendar | null;
  /** Receives the rebuilt joint streak. */
  apply: (state: StreakState) => void;
  storage?: StorageLike;
  now?: () => Date;
  newId?: () => string;
};

export type PartnerSync = {
  /** Queue one of this device's events (persisted; no network). */
  record: (event: StreakEvent) => Promise<void>;
  syncNow: () => Promise<SyncStatus>;
};

/** The Supabase client from EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY, or null if either is missing. */
export function supabaseFromEnv(): SupabaseClient | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    // No background token refresh: it would use the network during Shabbat. getSession()
    // in syncNow refreshes an expired token, and syncNow is guarded by isRestNow.
    auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function randomId(): string {
  const r = () => Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${r()}-${r()}`;
}

function fromRow(r: Row): SyncEvent {
  return {
    clientId: r.client_id,
    author: r.author,
    kind: r.kind,
    day: r.day,
    windowId: r.window_id,
    createdAt: r.created_at,
  };
}

export function createPartnerSync(deps: PartnerSyncDeps): PartnerSync {
  const storage = deps.storage ?? AsyncStorage;
  const now = deps.now ?? (() => new Date());
  const newId = deps.newId ?? randomId;
  let queue: Promise<unknown> = Promise.resolve();

  // Serialise all reads/writes of the persisted state.
  function serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = queue.then(fn, fn);
    queue = run.catch(() => undefined);
    return run;
  }

  async function load(): Promise<Persisted> {
    const raw = await storage.getItem(SYNC_STORAGE_KEY);
    const empty: Persisted = { outbox: [], log: [], cursor: null };
    return raw ? { ...empty, ...(JSON.parse(raw) as Partial<Persisted>) } : empty;
  }

  const save = (p: Persisted) => storage.setItem(SYNC_STORAGE_KEY, JSON.stringify(p));

  async function userId(client: SupabaseClient): Promise<string | null> {
    const { data } = await client.auth.getSession();
    if (data.session) return data.session.user.id;
    const signIn = await client.auth.signInAnonymously();
    return signIn.error ? null : (signIn.data.user?.id ?? null);
  }

  async function sync(client: SupabaseClient): Promise<SyncStatus> {
    const uid = await userId(client);
    if (!uid) return 'error';
    // RLS returns only the members of the caller's own couple.
    const members = await client.from('members').select('user_id, couple_id').order('joined_at');
    if (members.error) return 'error';
    const rows = (members.data ?? []) as { user_id: string; couple_id: string }[];
    const coupleId = rows.find((m) => m.user_id === uid)?.couple_id;
    // Until a partner has joined, keep the outbox and the solo streak as they are.
    if (!coupleId || rows.length < 2) return 'unpaired';

    const state = await load();
    if (state.outbox.length > 0) {
      const rows = state.outbox.map((e) => ({
        couple_id: coupleId,
        author: uid,
        kind: e.kind,
        day: e.day,
        window_id: e.windowId,
        client_id: e.clientId,
      }));
      const push = await client
        .from('streak_events')
        .upsert(rows, { onConflict: 'client_id', ignoreDuplicates: true });
      if (push.error) return 'error';
      state.log = mergeLogs(state.log, state.outbox.map((e) => ({ ...e, author: uid })));
      state.outbox = [];
      await save(state);
    }

    let query = client.from('streak_events').select('*').eq('couple_id', coupleId);
    if (state.cursor) {
      const since = new Date(new Date(state.cursor).getTime() - CURSOR_OVERLAP_MS);
      query = query.gte('created_at', since.toISOString());
    }
    const pull = await query.order('created_at', { ascending: true });
    if (pull.error) return 'error';
    const remote = ((pull.data ?? []) as Row[]).map(fromRow);
    state.log = mergeLogs(state.log, remote);
    for (const e of remote) {
      if (!state.cursor || new Date(e.createdAt) > new Date(state.cursor)) state.cursor = e.createdAt;
    }
    await save(state);

    const all = mergeLogs(state.outbox, state.log);
    const from = earliestDay(all);
    const cal = from ? deps.calendar(from) : null;
    if (cal) deps.apply(rebuildStreak(all, uid, cal));
    return 'synced';
  }

  return {
    record: (event) =>
      serial(async () => {
        if (!deps.client) return;
        let e: Omit<SyncEvent, 'clientId' | 'author' | 'createdAt'>;
        if (event.type === 'dayCompleted' && event.by === 'me') {
          e = { kind: 'dayCompleted', day: event.day, windowId: null };
        } else if (event.type === 'appOpenedDuringRest' && event.by === 'me') {
          e = { kind: 'appOpenedDuringRest', day: null, windowId: event.windowId };
        } else {
          return;
        }
        const state = await load();
        // The author is set to the signed-in user id when pushed.
        state.outbox.push({ ...e, clientId: newId(), author: '', createdAt: now().toISOString() });
        await save(state);
      }),
    syncNow: () =>
      serial(async () => {
        if (!deps.client) return 'disabled';
        if (deps.isRestNow()) return 'rest';
        try {
          return await sync(deps.client);
        } catch {
          return 'error';
        }
      }),
  };
}

/**
 * Wire partner sync to the streak store: this device's events are queued as they are
 * dispatched, and a sync applies the rebuilt joint streak. Returns null (solo mode)
 * when Supabase is not configured.
 */
export function connectStreakSync(
  deps: Pick<PartnerSyncDeps, 'isRestNow' | 'calendar'> & { client?: SupabaseClient | null },
): PartnerSync | null {
  const client = deps.client === undefined ? supabaseFromEnv() : deps.client;
  if (!client) return null;
  const sync = createPartnerSync({
    client,
    isRestNow: deps.isRestNow,
    calendar: deps.calendar,
    apply: (state) => useStreak.getState().applyRebuilt(state),
  });
  setStreakEventListener((event) => void sync.record(event));
  return sync;
}
