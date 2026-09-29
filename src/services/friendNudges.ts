/**
 * Nudges between friends, through Supabase (`friend_nudges`). The same presets as partner
 * nudges: one per friend per day, never sent, pulled or shown during a rest window (Shabbat /
 * Yom Tov). A no-op without env config.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { isNudgeKind, oldestNudgeDay, type NudgeKind } from '../lib/nudges';

export type FriendNudgeError = 'disabled' | 'rest' | 'limit' | 'error';
export type FriendNudgeSend = { ok: true } | { ok: false; error: FriendNudgeError };

/** A nudge a friend sent me. */
export type FriendNudge = { id: string; sender: string; kind: NudgeKind; day: string; createdAt: string };

export type FriendNudgesDeps = {
  client: SupabaseClient | null;
  isRestNow: () => boolean;
  /** Today's civil date, 'YYYY-MM-DD'. */
  today: () => string;
  newId?: () => string;
};

export type FriendNudgesService = {
  /** Send today's nudge to one friend (once per friend per day). */
  send: (friendId: string, kind: NudgeKind) => Promise<FriendNudgeSend>;
  /** Recent nudges sent to me, oldest first; null if unavailable (rest window, error, no config). */
  pull: () => Promise<FriendNudge[] | null>;
  /** Friends I already nudged today (from the server), or null if unavailable. */
  sentToday: () => Promise<string[] | null>;
};

type Row = { sender: string; kind: string; day: string; created_at: string; client_id: string };

function randomId(): string {
  const r = () => Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${r()}-${r()}`;
}

async function userId(client: SupabaseClient): Promise<string | null> {
  const { data } = await client.auth.getSession();
  if (data.session) return data.session.user.id;
  const signIn = await client.auth.signInAnonymously();
  return signIn.error ? null : (signIn.data.user?.id ?? null);
}

export function createFriendNudgesService(deps: FriendNudgesDeps): FriendNudgesService {
  const newId = deps.newId ?? randomId;
  return {
    send: async (friendId, kind) => {
      const client = deps.client;
      if (!client) return { ok: false, error: 'disabled' };
      if (deps.isRestNow()) return { ok: false, error: 'rest' };
      try {
        const uid = await userId(client);
        if (!uid) return { ok: false, error: 'error' };
        const insert = await client
          .from('friend_nudges')
          .insert({ sender: uid, recipient: friendId, kind, day: deps.today(), client_id: newId() });
        // 23505: already nudged this friend today (maybe from another device).
        if (insert.error?.code === '23505') return { ok: false, error: 'limit' };
        if (insert.error) return { ok: false, error: 'error' };
        return { ok: true };
      } catch {
        return { ok: false, error: 'error' };
      }
    },
    pull: async () => {
      const client = deps.client;
      if (!client || deps.isRestNow()) return null;
      try {
        const uid = await userId(client);
        if (!uid) return null;
        const res = await client
          .from('friend_nudges')
          .select('sender, kind, day, created_at, client_id')
          .eq('recipient', uid)
          .gte('day', oldestNudgeDay(deps.today()))
          .order('created_at');
        if (res.error) return null;
        return ((res.data ?? []) as Row[]).flatMap((r) =>
          isNudgeKind(r.kind)
            ? [{ id: r.client_id, sender: r.sender, kind: r.kind, day: r.day, createdAt: r.created_at }]
            : [],
        );
      } catch {
        return null;
      }
    },
    sentToday: async () => {
      const client = deps.client;
      if (!client || deps.isRestNow()) return null;
      try {
        const uid = await userId(client);
        if (!uid) return null;
        const res = await client.from('friend_nudges').select('recipient').eq('sender', uid).eq('day', deps.today());
        if (res.error) return null;
        return ((res.data ?? []) as { recipient: string }[]).map((r) => r.recipient);
      } catch {
        return null;
      }
    },
  };
}
