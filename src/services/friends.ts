/**
 * Friends, through Supabase (`friend_invites`, `friendships`). A friend is added with a one-time
 * invite code; either side can remove the friendship. Names come from `profiles`, which friends
 * may read. Never uses the network during a rest window (Shabbat / Yom Tov). A no-op without
 * env config.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { pullDisplayNames } from './profiles';

export type FriendError =
  | 'disabled'
  | 'rest'
  | 'invalid'
  | 'used'
  | 'self'
  | 'alreadyFriends'
  | 'rateLimited'
  | 'error';
export type FriendResult<T> = { ok: true; value: T } | { ok: false; error: FriendError };

/** A friend: their user id, display name (null if they have not set one) and since when. */
export type Friend = { id: string; name: string | null; since: string };

export type FriendsDeps = {
  /** null disables friends (no env config). */
  client: SupabaseClient | null;
  /** True during a Shabbat / Yom Tov window: then no network at all. */
  isRestNow: () => boolean;
};

export type FriendsService = {
  /** A new 6-character invite code (7 days, single use). */
  createInvite: () => Promise<FriendResult<string>>;
  /** Become friends with the code's owner; returns their user id. */
  redeemInvite: (code: string) => Promise<FriendResult<string>>;
  /** This user's friends with their names, sorted by name. */
  list: () => Promise<FriendResult<Friend[]>>;
  /** End the friendship with this user. */
  remove: (friendId: string) => Promise<FriendResult<null>>;
};

/** Maps a server error message to a friendly error key. */
export function friendError(message: string | undefined): FriendError {
  if (message?.includes('invalid_or_expired')) return 'invalid';
  if (message?.includes('invite_used')) return 'used';
  if (message?.includes('self_invite')) return 'self';
  if (message?.includes('already_friends')) return 'alreadyFriends';
  if (message?.includes('rate_limited')) return 'rateLimited';
  return 'error';
}

type FriendshipRow = { user_a: string; user_b: string; created_at: string };

export function createFriendsService(deps: FriendsDeps): FriendsService {
  async function userId(client: SupabaseClient): Promise<string | null> {
    const { data } = await client.auth.getSession();
    if (data.session) return data.session.user.id;
    const signIn = await client.auth.signInAnonymously();
    return signIn.error ? null : (signIn.data.user?.id ?? null);
  }

  async function call<T>(fn: (client: SupabaseClient, uid: string) => Promise<FriendResult<T>>): Promise<FriendResult<T>> {
    const client = deps.client;
    if (!client) return { ok: false, error: 'disabled' };
    if (deps.isRestNow()) return { ok: false, error: 'rest' };
    try {
      const uid = await userId(client);
      if (!uid) return { ok: false, error: 'error' };
      return await fn(client, uid);
    } catch {
      return { ok: false, error: 'error' };
    }
  }

  return {
    createInvite: () =>
      call(async (client) => {
        const { data, error } = await client.rpc('create_friend_invite');
        if (error || typeof data !== 'string') return { ok: false, error: friendError(error?.message) };
        return { ok: true, value: data };
      }),
    redeemInvite: (code) =>
      call(async (client) => {
        const { data, error } = await client.rpc('redeem_friend_invite', { code: code.trim().toUpperCase() });
        if (error || typeof data !== 'string') return { ok: false, error: friendError(error?.message) };
        return { ok: true, value: data };
      }),
    list: () =>
      call(async (client, uid) => {
        const res = await client.from('friendships').select('user_a, user_b, created_at');
        if (res.error) return { ok: false, error: 'error' };
        const rows = (res.data ?? []) as FriendshipRow[];
        const ids = rows.map((r) => (r.user_a === uid ? r.user_b : r.user_a));
        const names = (await pullDisplayNames(client, ids)) ?? {};
        const friends = rows.map((r, i) => ({ id: ids[i], name: names[ids[i]] ?? null, since: r.created_at }));
        friends.sort((a, b) => (a.name ?? '￿').localeCompare(b.name ?? '￿') || a.since.localeCompare(b.since));
        return { ok: true, value: friends };
      }),
    remove: (friendId) =>
      call(async (client, uid) => {
        const [a, b] = uid < friendId ? [uid, friendId] : [friendId, uid];
        const { error } = await client.from('friendships').delete().eq('user_a', a).eq('user_b', b);
        if (error) return { ok: false, error: 'error' };
        return { ok: true, value: null };
      }),
  };
}
