/**
 * Notes shared with the partner and friends, through Supabase (`shared_notes`, with
 * `shared_note_recipients` for chosen friends). Notes are private by default; only highlights
 * the user chose to share are sent: the note, its quote and its place. Changes go into a
 * persisted outbox (the latest change per note wins) and are sent by `syncNow()`, which also
 * pulls the notes others shared with this user (RLS decides which are visible). No network during a rest
 * window: changes wait in the outbox until after havdalah. A no-op without env config.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Anchor, Highlight, HighlightColor } from '../lib/highlights';
import {
  audienceOf, canShareHighlight, mergeSharedNotes, SHARED_NOTE_MAX, type SharedNote,
} from '../lib/sharedNotes';
import { pullDisplayNames } from './profiles';

export const SHARED_NOTES_STORAGE_KEY = 'daily-keruv/shared-notes';
// Re-read a little before the cursor so rows committed late are not missed (merging is idempotent).
const CURSOR_OVERLAP_MS = 5 * 60 * 1000;
// Postgres errors that re-sending the same row can never fix (check, not-null, too long, bad text).
const REJECTED_CODES = new Set(['23514', '23502', '22001', '22P02']);

export type SharedNotesStatus = 'disabled' | 'rest' | 'unpaired' | 'synced' | 'error';

type StorageLike = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

/** A row as sent: couple_id and author_id are added at send time; `recipients` go to their own table. */
type OutRow = {
  id: string;
  anchor: Anchor;
  quote: string;
  note: string;
  color: HighlightColor;
  book_id: string;
  deleted: boolean;
  to_partner: boolean;
  to_all_friends: boolean;
  recipients: string[];
};

type Row = Omit<OutRow, 'recipients'> & { couple_id: string | null; author_id: string; updated_at: string };

type Persisted = {
  /** Changes not yet sent, by shared note id. */
  outbox: Record<string, OutRow>;
  /** Notes others shared with me (the partner's and friends'). */
  partner: SharedNote[];
  /** Largest updated_at pulled so far. */
  cursor: string | null;
  /** The couple the partner notes came from (a new couple starts afresh). */
  coupleId: string | null;
  /** Whether the couple had a partner at the last sync (gaining one re-sends the shared notes). */
  hasPartner?: boolean;
};

export type SharedNotesDeps = {
  /** null disables sharing (no env config). */
  client: SupabaseClient | null;
  /** True during a Shabbat / Yom Tov window: then no network at all. */
  isRestNow: () => boolean;
  /** Receives the notes shared with me after each pull (or when they are cleared). */
  onNotes?: (notes: SharedNote[]) => void;
  /** This user's highlights marked shared: re-sent whenever the couple changes. */
  sharedHighlights?: () => readonly Highlight[];
  /** The ids of this user's current friends, when known: other chosen recipients are not sent. */
  friendIds?: () => readonly string[];
  /** Chosen recipients that are no longer friends (or the server rejected): drop them from the notes. */
  onStaleRecipients?: (noteId: string, ids: string[]) => void;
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
  const a = audienceOf(h);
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
    to_partner: a.partner,
    to_all_friends: a.allFriends,
    recipients: a.allFriends ? [] : a.friendIds,
  };
}

function fromRow(r: Row, names: Record<string, string>): SharedNote {
  return {
    id: r.id,
    authorId: r.author_id,
    authorName: names[r.author_id] ?? null,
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
    if (!raw) return empty;
    const state = { ...empty, ...(JSON.parse(raw) as Partial<Persisted>) };
    // Rows queued before friends existed were partner shares and have no audience fields.
    for (const [id, r] of Object.entries(state.outbox)) {
      state.outbox[id] = {
        ...r,
        to_partner: r.to_partner ?? true,
        to_all_friends: r.to_all_friends ?? false,
        recipients: r.recipients ?? [],
      };
    }
    return state;
  }

  const save = (p: Persisted) => storage.setItem(SHARED_NOTES_STORAGE_KEY, JSON.stringify(p));

  async function userId(client: SupabaseClient): Promise<string | null> {
    const { data } = await client.auth.getSession();
    if (data.session) return data.session.user.id;
    const signIn = await client.auth.signInAnonymously();
    return signIn.error ? null : (signIn.data.user?.id ?? null);
  }

  /** The row as the server stores it (no recipients list); a partner share needs the couple. */
  const asServerRow = (r: OutRow, coupleId: string | null, uid: string) => {
    const { recipients: _recipients, ...row } = r;
    // Without a couple a partner + friends note goes out for the friends only.
    const partner = r.to_partner && !!coupleId;
    return { ...row, to_partner: partner, couple_id: partner ? coupleId : null, author_id: uid };
  };

  /** Make the recipients table match the row's chosen friends. Returns the error, if any. */
  async function sendRecipients(client: SupabaseClient, r: OutRow) {
    if (r.deleted) return null; // Soft-deleted: nobody can see it any more.
    const friends = deps.friendIds?.() ?? [];
    // Only when the friends list is known (a cold, empty cache proves nothing).
    const keep = friends.length > 0 ? r.recipients.filter((id) => friends.includes(id)) : r.recipients;
    const stale = r.recipients.filter((id) => !keep.includes(id));
    const del = await client.from('shared_note_recipients').delete().eq('note_id', r.id);
    if (del.error) return del.error;
    const rows = keep.map((user_id) => ({ note_id: r.id, user_id }));
    let error: { code?: string } | null = null;
    if (rows.length > 0) {
      error = (await client.from('shared_note_recipients').insert(rows)).error;
      if (error && REJECTED_CODES.has(error.code ?? '')) {
        // One recipient is no longer a friend: insert one by one, skipping only the rejected.
        error = null;
        for (const row of rows) {
          const one = await client.from('shared_note_recipients').insert([row]);
          if (!one.error) continue;
          if (REJECTED_CODES.has(one.error.code ?? '')) stale.push(row.user_id);
          else error = one.error;
        }
      }
    }
    if (stale.length > 0) deps.onStaleRecipients?.(r.id, stale);
    return error;
  }

  /**
   * Send the outbox, clearing what the server took. If the batch fails, each row is tried on
   * its own: a row the server rejects outright (a check it breaks) is dropped so it cannot
   * block the others; rows that failed for other reasons (offline) stay queued. A partner
   * share waits while there is no couple. True if all sent.
   */
  async function pushOutbox(client: SupabaseClient, state: Persisted, coupleId: string | null, uid: string): Promise<boolean> {
    // Without a partner, a partner-only note waits (there is nobody to send it to yet).
    const out = Object.values(state.outbox).filter(
      (r) => !r.to_partner || coupleId || r.to_all_friends || r.recipients.length > 0,
    );
    if (out.length === 0) return true;
    let ok = true;
    const finish = async (r: OutRow) => {
      const err = await sendRecipients(client, r);
      if (!err || REJECTED_CODES.has(err.code ?? '')) delete state.outbox[r.id];
      else ok = false;
    };
    const batch = await client
      .from('shared_notes')
      .upsert(out.map((r) => asServerRow(r, coupleId, uid)), { onConflict: 'id' });
    // No change can have been queued meanwhile: calls are serialised.
    if (!batch.error) {
      for (const r of out) await finish(r);
      return ok;
    }
    for (const r of out) {
      const one = await client.from('shared_notes').upsert([asServerRow(r, coupleId, uid)], { onConflict: 'id' });
      if (!one.error) await finish(r);
      else if (REJECTED_CODES.has(one.error.code ?? '')) delete state.outbox[r.id];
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
    const hasPartner = !!coupleId && list.length >= 2;
    const state = await load();
    if (state.coupleId !== coupleId || !!state.hasPartner !== hasPartner) {
      state.cursor = null;
      state.coupleId = coupleId;
      state.hasPartner = hasPartner;
      // A new couple (or none, or the first sync): send every note marked shared again, so a
      // partner share reaches the new partner. Friends' notes are re-sent harmlessly.
      for (const h of deps.sharedHighlights?.() ?? []) {
        const row = h.shared ? toRow(h, false) : null;
        if (row && !state.outbox[row.id]) state.outbox[row.id] = row;
      }
    }

    // A failed send never stops the pull below. Without a partner, partner shares wait.
    const sent = await pushOutbox(client, state, hasPartner ? coupleId : null, uid);
    await save(state);

    // Notes visible to me: RLS covers the partner's (same couple) and friends' (all or chosen).
    let query = client.from('shared_notes').select('*').neq('author_id', uid);
    if (state.cursor) {
      const since = new Date(new Date(state.cursor).getTime() - CURSOR_OVERLAP_MS);
      query = query.gte('updated_at', since.toISOString());
    }
    const pull = await query.order('updated_at', { ascending: true });
    if (pull.error) return 'error';
    // The ids still visible: a note that stops being shared with me (audience changed, unfriended,
    // unlinked) simply disappears from the server's view, so drop what is no longer listed.
    const visible = await client.from('shared_notes').select('id').neq('author_id', uid).eq('deleted', false).order('id');
    if (visible.error) return 'error';
    const visibleIds = new Set(((visible.data ?? []) as { id: string }[]).map((r) => r.id));

    let rows = ((pull.data ?? []) as Row[]).filter((r) => r.author_id !== uid);
    // Visible but never pulled (e.g. an older note whose author became a friend since): fetch it.
    const known = new Set([...rows.map((r) => r.id), ...state.partner.map((n) => n.id)]);
    const missing = [...visibleIds].filter((id) => !known.has(id));
    if (missing.length > 0) {
      const extra = await client.from('shared_notes').select('*').in('id', missing);
      if (extra.error) return 'error';
      rows = [...rows, ...((extra.data ?? []) as Row[])];
    }
    const authorIds = [...new Set([...rows.map((r) => r.author_id), ...state.partner.map((n) => n.authorId)])];
    const names = (await pullDisplayNames(client, authorIds)) ?? {};
    const remote = rows.map((r) => fromRow(r, names));
    state.partner = mergeSharedNotes(state.partner, remote)
      .filter((n) => visibleIds.has(n.id))
      .map((n) => (names[n.authorId] ? { ...n, authorName: names[n.authorId] } : n));
    for (const n of remote) if (!state.cursor || n.updatedAt > state.cursor) state.cursor = n.updatedAt;
    await save(state);
    deps.onNotes?.(state.partner);
    return !sent ? 'error' : hasPartner ? 'synced' : 'unpaired';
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
