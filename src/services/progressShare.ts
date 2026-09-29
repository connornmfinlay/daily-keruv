/**
 * Progress sharing with friends, through Supabase (`progress_summaries`). Only five numbers leave
 * the device: streak, level, XP, Shabbatot kept and the update time. Never uses the network during
 * a rest window (Shabbat / Yom Tov). A no-op without env config.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export type ProgressSummary = {
  streak: number;
  level: number;
  xp: number;
  shabbatot: number;
};

/** A friend's summary as pulled from the server. */
export type FriendProgress = ProgressSummary & { updatedAt: string };

export type ShareStatus = 'ok' | 'rest' | 'disabled' | 'error';

export type ProgressShareDeps = {
  /** null disables sharing (no env config). */
  client: SupabaseClient | null;
  /** True during a Shabbat / Yom Tov window: then no network at all. */
  isRestNow: () => boolean;
};

export type ProgressShareService = {
  /** Upsert this user's own summary. */
  push: (summary: ProgressSummary) => Promise<ShareStatus>;
  /** Delete this user's own row (sharing turned off). */
  remove: () => Promise<ShareStatus>;
  /** Friends' summaries by user id. */
  pull: (friendIds: string[]) => Promise<{ status: ShareStatus; value: Record<string, FriendProgress> }>;
};

const whole = (n: number, min: number) => Math.max(min, Math.floor(Number.isFinite(n) ? n : min));

type Row = { user_id: string; streak: number; level: number; xp: number; shabbatot: number; updated_at: string };

export function createProgressShareService(deps: ProgressShareDeps): ProgressShareService {
  async function userId(client: SupabaseClient): Promise<string | null> {
    const { data } = await client.auth.getSession();
    if (data.session) return data.session.user.id;
    const signIn = await client.auth.signInAnonymously();
    return signIn.error ? null : (signIn.data.user?.id ?? null);
  }

  async function call(fn: (client: SupabaseClient, uid: string) => Promise<ShareStatus>): Promise<ShareStatus> {
    const client = deps.client;
    if (!client) return 'disabled';
    if (deps.isRestNow()) return 'rest';
    try {
      const uid = await userId(client);
      return uid ? await fn(client, uid) : 'error';
    } catch {
      return 'error';
    }
  }

  return {
    push: (s) =>
      call(async (client, uid) => {
        const { error } = await client.from('progress_summaries').upsert({
          user_id: uid,
          streak: whole(s.streak, 0),
          level: whole(s.level, 1),
          xp: whole(s.xp, 0),
          shabbatot: whole(s.shabbatot, 0),
          updated_at: new Date().toISOString(),
        });
        return error ? 'error' : 'ok';
      }),
    remove: () =>
      call(async (client, uid) => {
        const { error } = await client.from('progress_summaries').delete().eq('user_id', uid);
        return error ? 'error' : 'ok';
      }),
    pull: async (friendIds) => {
      const empty: Record<string, FriendProgress> = {};
      const client = deps.client;
      if (!client) return { status: 'disabled', value: empty };
      if (deps.isRestNow()) return { status: 'rest', value: empty };
      if (friendIds.length === 0) return { status: 'ok', value: empty };
      try {
        const res = await client
          .from('progress_summaries')
          .select('user_id, streak, level, xp, shabbatot, updated_at')
          .in('user_id', friendIds);
        if (res.error) return { status: 'error', value: empty };
        const value: Record<string, FriendProgress> = {};
        for (const r of (res.data ?? []) as Row[]) {
          if (!friendIds.includes(r.user_id)) continue;
          value[r.user_id] = {
            streak: whole(r.streak, 0),
            level: whole(r.level, 1),
            xp: whole(r.xp, 0),
            shabbatot: whole(r.shabbatot, 0),
            updatedAt: r.updated_at,
          };
        }
        return { status: 'ok', value };
      } catch {
        return { status: 'error', value: empty };
      }
    },
  };
}
