/**
 * Joint streak sync with Supabase. This device's streak events go into a persisted outbox;
 * `syncNow()` pushes the outbox, pulls the couple's log since the last cursor and rebuilds
 * the joint streak. No network during rest windows; a no-op without env config (solo mode).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import {
  isNudgeKind,
  markSeen,
  oldestNudgeDay,
  pickIncoming,
  sendBlock,
  type NudgeBlock,
  type NudgeEvent,
  type NudgeKind,
} from '../lib/nudges';
import type { StreakEvent, StreakState } from '../lib/streak';
import {
  earliestDay,
  mergeLogs,
  rebuildStreak,
  type SyncCalendar,
  type SyncEvent,
  type SyncKind,
} from '../lib/streakSync';
import { civilDay } from '../lib/time';
import { setStreakEventListener, useStreak } from '../state/streak';
import { pullDisplayNames } from './profiles';

export const SYNC_STORAGE_KEY = 'daily-keruv/partner-sync';
// Re-read a little before the cursor so rows committed late with an earlier created_at
// are not missed; duplicates are dropped by clientId when merging.
const CURSOR_OVERLAP_MS = 5 * 60 * 1000;

export type SyncStatus = 'disabled' | 'rest' | 'unpaired' | 'synced' | 'error';

/** What a sync learned about the couple, for the Partner screen and the streak card. */
export type SyncInfo = {
  paired: boolean;
  /** Latest day this device's user completed (from the log and the outbox). */
  myLastDay: string | null;
  /** Latest day the partner completed (from the log). */
  partnerLastDay: string | null;
  /** When the last successful sync finished (ISO), or null. */
  syncedAt: string | null;
  /** A nudge from the partner waiting to be shown, or null. */
  nudge: IncomingNudge | null;
  /** The civil day this device last sent a nudge (the one-a-day limit), or null. */
  lastNudgeDay: string | null;
  /** The partner's display name (from their profile), or null when unknown. */
  partnerName: string | null;
  /** The partner's user id (from the members list), to tell their notes from a friend's. */
  partnerId?: string | null;
};

export type IncomingNudge = { id: string; kind: NudgeKind; day: string };

/** Why a nudge was not sent. */
export type NudgeError = NudgeBlock | 'disabled' | 'unpaired' | 'error';
export type NudgeResult = { ok: true } | { ok: false; error: NudgeError };

/** Why a pairing call failed. `disabled` = no config, `rest` = Shabbat / Yom Tov now. */
export type PairError = 'disabled' | 'rest' | 'invalid' | 'full' | 'alreadyPaired' | 'error';
export type PairResult<T> = { ok: true; value: T } | { ok: false; error: PairError };

type StorageLike = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

type Persisted = {
  /** Local events not yet pushed. */
  outbox: SyncEvent[];
  /** Every event known to be on the server (both partners). */
  log: SyncEvent[];
  /** Largest created_at pulled so far. */
  cursor: string | null;
  /** Civil day of this device's last sent nudge. */
  lastNudgeDay: string | null;
  /** Ids of nudges already shown (and dismissed). */
  seenNudges: string[];
};

type NudgeRow = {
  client_id: string;
  sender: string;
  kind: string;
  day: string;
  created_at: string;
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
  /** Today's civil date in the user's zone, 'YYYY-MM-DD' (for the one-nudge-a-day limit). */
  today?: () => string;
  /** False when the user turned partner nudges off: none are sent, pulled or shown. */
  nudgesEnabled?: () => boolean;
  /** Receives the rebuilt joint streak. */
  apply: (state: StreakState) => void;
  /** Receives what each sync (or pairing change) learned; a partial update when a day is queued. */
  onInfo?: (info: Partial<SyncInfo>) => void;
  storage?: StorageLike;
  now?: () => Date;
  newId?: () => string;
};

export type PartnerSync = {
  /** Queue one of this device's events (persisted; no network). */
  record: (event: StreakEvent) => Promise<void>;
  syncNow: () => Promise<SyncStatus>;
  /** Create a 6-character invite code for this user's couple (`create_invite`). */
  createInvite: () => Promise<PairResult<string>>;
  /** Join the partner's couple with their code (`redeem_invite`), then sync. */
  redeemInvite: (code: string) => Promise<PairResult<null>>;
  /** Dissolve the couple for both partners (`leave_couple`); the local streak is kept. */
  unlink: () => Promise<PairResult<null>>;
  /** Send today's nudge to the partner (once a day; never during a rest window). */
  sendNudge: (kind: NudgeKind) => Promise<NudgeResult>;
  /** Mark a received nudge as seen so it is not shown again (no network). */
  dismissNudge: (id: string) => Promise<void>;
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

let appClient: SupabaseClient | null | undefined;

/** One Supabase client for the whole app (streak sync and shared notes share its session). */
export function appSupabase(): SupabaseClient | null {
  if (appClient === undefined) appClient = supabaseFromEnv();
  return appClient;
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

function pairError(message: string | undefined): PairError {
  if (message?.includes('invalid_or_expired')) return 'invalid';
  if (message?.includes('couple_full')) return 'full';
  if (message?.includes('already_paired')) return 'alreadyPaired';
  return 'error';
}

function fromNudgeRow(r: NudgeRow): NudgeEvent | null {
  if (!isNudgeKind(r.kind) || typeof r.sender !== 'string' || typeof r.day !== 'string') return null;
  return { clientId: r.client_id, sender: r.sender, kind: r.kind, day: r.day, createdAt: r.created_at };
}

const later = (a: string | null, b: string): string => (a !== null && a > b ? a : b);

/** Latest completed day per side: this user's (log + outbox) and the partner's. */
function lastDays(log: SyncEvent[], outbox: SyncEvent[], uid: string) {
  let myLastDay: string | null = null;
  let partnerLastDay: string | null = null;
  for (const e of [...log, ...outbox.map((o) => ({ ...o, author: uid }))]) {
    if (e.kind !== 'dayCompleted' || !e.day) continue;
    if (e.author === uid) myLastDay = later(myLastDay, e.day);
    else partnerLastDay = later(partnerLastDay, e.day);
  }
  return { myLastDay, partnerLastDay };
}

export function createPartnerSync(deps: PartnerSyncDeps): PartnerSync {
  const storage = deps.storage ?? AsyncStorage;
  const now = deps.now ?? (() => new Date());
  const newId = deps.newId ?? randomId;
  const today = deps.today ?? (() => civilDay(now()));
  const nudgesOn = deps.nudgesEnabled ?? (() => true);
  let queue: Promise<unknown> = Promise.resolve();

  // Serialise all reads/writes of the persisted state.
  function serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = queue.then(fn, fn);
    queue = run.catch(() => undefined);
    return run;
  }

  async function load(): Promise<Persisted> {
    const raw = await storage.getItem(SYNC_STORAGE_KEY);
    const empty: Persisted = { outbox: [], log: [], cursor: null, lastNudgeDay: null, seenNudges: [] };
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
    if (!coupleId || rows.length < 2) {
      // Unlinked (by either partner): forget the old couple's log so it never mixes with a new one.
      if (!coupleId) await forgetCouple();
      deps.onInfo?.({ paired: false, partnerLastDay: null, nudge: null, partnerName: null, partnerId: null });
      return 'unpaired';
    }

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
    const nudge = await pullNudge(client, coupleId, uid, state);
    // Pulled with the members list; a failure keeps the cached name.
    const partnerId = rows.find((m) => m.user_id !== uid)?.user_id;
    const names = partnerId ? await pullDisplayNames(client, [partnerId]) : null;
    deps.onInfo?.({
      ...(names && partnerId ? { partnerName: names[partnerId] ?? null } : {}),
      paired: true,
      partnerId: partnerId ?? null,
      ...lastDays(state.log, state.outbox, uid),
      syncedAt: now().toISOString(),
      nudge,
      lastNudgeDay: state.lastNudgeDay,
    });
    return 'synced';
  }

  /** The partner's newest unseen recent nudge. A failure here never fails the streak sync. */
  async function pullNudge(
    client: SupabaseClient,
    coupleId: string,
    uid: string,
    state: Persisted,
  ): Promise<IncomingNudge | null> {
    if (!nudgesOn()) return null;
    try {
      const day = today();
      const res = await client
        .from('nudges')
        .select('*')
        .eq('couple_id', coupleId)
        .gte('day', oldestNudgeDay(day))
        .order('created_at', { ascending: true });
      if (res.error) return null;
      const list = ((res.data ?? []) as NudgeRow[]).flatMap((r) => fromNudgeRow(r) ?? []);
      // Sync never runs during a rest window, so a nudge is only ever picked up outside one.
      const pick = pickIncoming(list, {
        myId: uid,
        seen: state.seenNudges,
        today: day,
        restNow: deps.isRestNow(),
        enabled: true,
      });
      return pick ? { id: pick.clientId, kind: pick.kind, day: pick.day } : null;
    } catch {
      return null;
    }
  }

  async function forgetCouple(): Promise<void> {
    const state = await load();
    if (state.log.length === 0 && state.cursor === null) return;
    await save({ ...state, log: [], cursor: null });
  }

  /** Runs a pairing RPC as the signed-in user; never during a rest window. */
  function pairCall<T>(fn: (client: SupabaseClient) => Promise<PairResult<T>>): Promise<PairResult<T>> {
    return serial(async () => {
      if (!deps.client) return { ok: false, error: 'disabled' };
      if (deps.isRestNow()) return { ok: false, error: 'rest' };
      try {
        if (!(await userId(deps.client))) return { ok: false, error: 'error' };
        return await fn(deps.client);
      } catch {
        return { ok: false, error: 'error' };
      }
    });
  }

  function syncNowImpl(): Promise<SyncStatus> {
    return serial(async () => {
      if (!deps.client) return 'disabled';
      if (deps.isRestNow()) return 'rest';
      try {
        return await sync(deps.client);
      } catch {
        return 'error';
      }
    });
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
        if (e.kind === 'dayCompleted') deps.onInfo?.({ myLastDay: e.day });
      }),
    syncNow: syncNowImpl,
    createInvite: () =>
      pairCall(async (client) => {
        const { data, error } = await client.rpc('create_invite');
        if (error || typeof data !== 'string') return { ok: false, error: pairError(error?.message) };
        return { ok: true, value: data };
      }),
    redeemInvite: async (code) => {
      const result = await pairCall<null>(async (client) => {
        const { error } = await client.rpc('redeem_invite', { code: code.trim().toUpperCase() });
        if (error) return { ok: false, error: pairError(error.message) };
        // A fresh couple: start its log from scratch.
        await forgetCouple();
        return { ok: true, value: null };
      });
      if (result.ok) await syncNowImpl();
      return result;
    },
    sendNudge: (kind) =>
      serial(async (): Promise<NudgeResult> => {
        const client = deps.client;
        if (!client) return { ok: false, error: 'disabled' };
        const state = await load();
        const day = today();
        const block = sendBlock({
          enabled: nudgesOn(),
          restNow: deps.isRestNow(),
          lastSentDay: state.lastNudgeDay,
          today: day,
        });
        if (block) return { ok: false, error: block };
        try {
          const uid = await userId(client);
          if (!uid) return { ok: false, error: 'error' };
          const members = await client.from('members').select('user_id, couple_id').order('joined_at');
          if (members.error) return { ok: false, error: 'error' };
          const rows = (members.data ?? []) as { user_id: string; couple_id: string }[];
          const coupleId = rows.find((m) => m.user_id === uid)?.couple_id;
          if (!coupleId || rows.length < 2) return { ok: false, error: 'unpaired' };
          const insert = await client
            .from('nudges')
            .insert({ couple_id: coupleId, sender: uid, kind, day, client_id: newId() });
          // 23505: already sent today from another device / after a reinstall.
          const limited = insert.error?.code === '23505';
          if (insert.error && !limited) return { ok: false, error: 'error' };
          state.lastNudgeDay = day;
          await save(state);
          deps.onInfo?.({ lastNudgeDay: day });
          return limited ? { ok: false, error: 'limit' } : { ok: true };
        } catch {
          return { ok: false, error: 'error' };
        }
      }),
    dismissNudge: (id) =>
      serial(async () => {
        const state = await load();
        state.seenNudges = markSeen(state.seenNudges, id);
        await save(state);
        deps.onInfo?.({ nudge: null });
      }),
    unlink: () =>
      pairCall(async (client) => {
        const { error } = await client.rpc('leave_couple');
        if (error) return { ok: false, error: pairError(error.message) };
        await forgetCouple();
        deps.onInfo?.({ paired: false, partnerLastDay: null, nudge: null, partnerName: null, partnerId: null });
        return { ok: true, value: null };
      }),
  };
}

/**
 * Wire partner sync to the streak store: this device's events are queued as they are
 * dispatched, and a sync applies the rebuilt joint streak. Returns null (solo mode)
 * when Supabase is not configured.
 */
export function connectStreakSync(
  deps: Pick<PartnerSyncDeps, 'isRestNow' | 'calendar' | 'onInfo' | 'today' | 'nudgesEnabled'> & { client?: SupabaseClient | null },
): PartnerSync | null {
  const client = deps.client === undefined ? appSupabase() : deps.client;
  if (!client) return null;
  const sync = createPartnerSync({
    client,
    isRestNow: deps.isRestNow,
    calendar: deps.calendar,
    onInfo: deps.onInfo,
    today: deps.today,
    nudgesEnabled: deps.nudgesEnabled,
    apply: (state) => useStreak.getState().applyRebuilt(state),
  });
  setStreakEventListener((event) => {
    const queued = sync.record(event);
    // Share a completed day with the partner straight away (a no-op during a rest window).
    if (event.type === 'dayCompleted' && event.by === 'me') void queued.then(() => sync.syncNow());
  });
  return sync;
}
