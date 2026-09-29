/**
 * Notes shared with the partner, through Supabase (`shared_notes`). Notes are private by
 * default; only highlights the user chose to share are sent: the note, its quote and its
 * place. Changes go into a persisted outbox (the latest change per note wins) and are sent
 * by `syncNow()`, which also pulls the partner's shared notes. No network during a rest
 * window: changes wait in the outbox until after havdalah. A no-op without env config.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Anchor, Highlight, HighlightColor } from '../lib/highlights';
import { canShareHighlight, mergeSharedNotes, SHARED_NOTE_MAX, type SharedNote } from '../lib/sharedNotes';

export const SHARED_NOTES_STORAGE_KEY = 'daily-keruv/shared-notes';
// Re-read a little before the cursor so rows committed late are not missed (merging is idempotent).
const CURSOR_OVERLAP_MS = 5 * 60 * 1000;
// Postgres errors that re-sending the same row can never fix (check, not-null, too long, bad text).
const REJECTED_CODES = new Set(['23514', '23502', '22001', '22P02']);

export type SharedNotesStatus = 'disabled' | 'rest' | 'unpaired' | 'synced' | 'error';

type StorageLike = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

/** A row as sent: couple_id and author_id are added at send time. */
type OutRow = {
  id: string;
  anchor: Anchor;
  quote: string;
  note: string;
  color: HighlightColor;
  book_id: string;
  deleted: boolean;
};

type Row = OutRow & { couple_id: string; author_id: string; updated_at: string };

type Persisted = {
  /** Changes not yet sent, by shared note id. */
  outbox: Record<string, OutRow>;
  /** The partner's shared notes. */
  partner: SharedNote[];
  /** Largest updated_at pulled so far. */
  cursor: string | null;
  /** The couple the partner notes came from (a new couple starts afresh). */
  coupleId: string | null;
};

export type SharedNotesDeps = {
  /** null disables sharing (no env config). */
  client: SupabaseClient | null;
  /** True during a Shabbat / Yom Tov window: then no network at all. */
  isRestNow: () => boolean;
  /** Receives the partner's shared notes after each pull (or when they are cleared). */
  onNotes?: (notes: SharedNote[]) => void;
  /** This user's highlights marked shared: re-sent whenever the couple changes. */
  sharedHighlights?: () => readonly Highlight[];
  storage?: StorageLike;
};

export type SharedNotesSync = {
  /** Queue a shared highlight (new or edited) and try to send it. */
  push: (h: Highlight) => Promise<void>;
  /** Queue a soft delete of a highlight that is no longer shared, and try to send it. */
  unshare: (h: Highlight) => Promise<void>;
  /** Send the outbox and pull the partner's shared notes. */
  syncNow: () => Promise<SharedNotesStatus>;
  /** The partner's notes kept on this device (no network). */
  cached: () => Promise<SharedNote[]>;
};

function toRow(h: Highlight, deleted: boolean): OutRow | null {
  // A quote over the limit is never shared (the sheet says so); it must stay whole to be found.
  if (!h.sharedId || !canShareHighlight(h)) return null;
  return {
    id: h.sharedId,
    anchor: h.anchor,
    quote: h.anchor.quote,
    note: (h.note ?? '').slice(0, SHARED_NOTE_MAX),
    color: h.color,
    book_id: h.bookId,
    deleted,
  };
}

function fromRow(r: Row): SharedNote {
  return {
    id: r.id,
    authorId: r.author_id,
    anchor: r.anchor,
    quote: r.quote,
    note: r.note ?? '',
    color: r.color,
    bookId: r.book_id,
    updatedAt: r.updated_at,
    deleted: r.deleted,
  };
}

export function createSharedNotesSync(deps: SharedNotesDeps): SharedNotesSync {
  const storage = deps.storage ?? AsyncStorage;
  let queue: Promise<unknown> = Promise.resolve();

  // Serialise all reads/writes of the persisted state.
  function serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = queue.then(fn, fn);
    queue = run.catch(() => undefined);
    return run;
  }

  async function load(): Promise<Persisted> {
    const raw = await storage.getItem(SHARED_NOTES_STORAGE_KEY);
    const empty: Persisted = { outbox: {}, partner: [], cursor: null, coupleId: null };
    return raw ? { ...empty, ...(JSON.parse(raw) as Partial<Persisted>) } : empty;
  }

  const save = (p: Persisted) => storage.setItem(SHARED_NOTES_STORAGE_KEY, JSON.stringify(p));

  async function userId(client: SupabaseClient): Promise<string | null> {
    const { data } = await client.auth.getSession();
    if (data.session) return data.session.user.id;
    const signIn = await client.auth.signInAnonymously();
    return signIn.error ? null : (signIn.data.user?.id ?? null);
  }

  /**
   * Send the outbox, clearing what the server took. If the batch fails, each row is tried on
   * its own: a row the server rejects outright (a check it breaks) is dropped so it cannot
   * block the others; rows that failed for other reasons (offline) stay queued. True if all sent.
   */
  async function pushOutbox(client: SupabaseClient, state: Persisted, coupleId: string, uid: string): Promise<boolean> {
    const out = Object.values(state.outbox);
    if (out.length === 0) return true;
    const withOwner = (r: OutRow) => ({ ...r, couple_id: coupleId, author_id: uid });
    const batch = await client.from('shared_notes').upsert(out.map(withOwner), { onConflict: 'id' });
    // No change can have been queued meanwhile: calls are serialised.
    if (!batch.error) {
      state.outbox = {};
      return true;
    }
    let ok = true;
    for (const r of out) {
      const one = await client.from('shared_notes').upsert([withOwner(r)], { onConflict: 'id' });
      if (!one.error || REJECTED_CODES.has(one.error.code ?? '')) delete state.outbox[r.id];
      else ok = false;
    }
    return ok;
  }

  async function sync(client: SupabaseClient): Promise<SharedNotesStatus> {
    const uid = await userId(client);
    if (!uid) return 'error';
    // RLS returns only the members of the caller's own couple.
    const members = await client.from('members').select('user_id, couple_id').order('joined_at');
    if (members.error) return 'error';
    const list = (members.data ?? []) as { user_id: string; couple_id: string }[];
    const coupleId = list.find((m) => m.user_id === uid)?.couple_id ?? null;
    const state = await load();
    if (!coupleId || list.length < 2) {
      if (!coupleId) {
        // Unlinked: forget the old couple's notes and anything waiting to go to it.
        if (state.coupleId || state.partner.length || state.cursor || Object.keys(state.outbox).length) {
          await save({ outbox: {}, partner: [], cursor: null, coupleId: null });
        }
      } else if (state.partner.length || state.cursor) {
        // No partner in the couple (yet, or any more): no partner notes either.
        await save({ ...state, partner: [], cursor: null });
      }
      deps.onNotes?.([]);
      return 'unpaired';
    }
    if (state.coupleId !== coupleId) {
      state.partner = [];
      state.cursor = null;
      state.coupleId = coupleId;
      // A new couple (or the first sync): send every note marked shared, so it reaches them too.
      for (const h of deps.sharedHighlights?.() ?? []) {
        const row = h.shared ? toRow(h, false) : null;
        if (row && !state.outbox[row.id]) state.outbox[row.id] = row;
      }
    }

    // A failed send never stops the pull below.
    const sent = await pushOutbox(client, state, coupleId, uid);
    await save(state);

    let query = client.from('shared_notes').select('*').eq('couple_id', coupleId).neq('author_id', uid);
    if (state.cursor) {
      const since = new Date(new Date(state.cursor).getTime() - CURSOR_OVERLAP_MS);
      query = query.gte('updated_at', since.toISOString());
    }
    const pull = await query.order('updated_at', { ascending: true });
    if (pull.error) return 'error';
    const remote = ((pull.data ?? []) as Row[]).filter((r) => r.author_id !== uid).map(fromRow);
    state.partner = mergeSharedNotes(state.partner, remote);
    for (const n of remote) if (!state.cursor || n.updatedAt > state.cursor) state.cursor = n.updatedAt;
    await save(state);
    deps.onNotes?.(state.partner);
    return sent ? 'synced' : 'error';
  }

  function syncNow(): Promise<SharedNotesStatus> {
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

  async function enqueue(h: Highlight, deleted: boolean): Promise<void> {
    const row = toRow(h, deleted);
    if (!deps.client || !row) return;
    await serial(async () => {
      const state = await load();
      state.outbox[row.id] = row;
      await save(state);
    });
    // A no-op during a rest window: the change waits in the outbox.
    await syncNow();
  }

  return {
    push: (h) => enqueue(h, false),
    unshare: (h) => enqueue(h, true),
    syncNow,
    cached: () => serial(async () => (await load()).partner),
  };
}
