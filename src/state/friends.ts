import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createFriendsService, type Friend, type FriendResult, type FriendsService } from '../services/friends';
import { appSupabase } from '../services/partnerSync';
import { isRestNow } from './restGuard';

export const FRIENDS_STORAGE_KEY = 'daily-keruv/friends';

/** The friends list, cached on-device so it shows offline and during a rest window. */
export const useFriends = create<{ friends: Friend[] }>()(
  persist(() => ({ friends: [] as Friend[] }), {
    name: FRIENDS_STORAGE_KEY,
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

/** undefined = not started yet; null = sync is not configured (solo mode). */
let service: FriendsService | null | undefined;

/** The friends service on the shared client, or null without env config. */
export function getFriendsService(): FriendsService | null {
  if (service === undefined) {
    const client = appSupabase();
    service = client ? createFriendsService({ client, isRestNow: () => isRestNow() }) : null;
  }
  return service;
}

/** Fetch the friends list and cache it; keeps the cached list on failure. */
export async function refreshFriends(): Promise<FriendResult<Friend[]>> {
  const s = getFriendsService();
  if (!s) return { ok: false, error: 'disabled' };
  const result = await s.list();
  if (result.ok) useFriends.setState({ friends: result.value });
  return result;
}

/** Remove a friend, then drop them from the cached list. */
export async function removeFriend(friendId: string): Promise<FriendResult<null>> {
  const s = getFriendsService();
  if (!s) return { ok: false, error: 'disabled' };
  const result = await s.remove(friendId);
  if (result.ok) useFriends.setState((st) => ({ friends: st.friends.filter((f) => f.id !== friendId) }));
  return result;
}

/** Replace the running service (tests only); a client creates one, undefined resets. */
export function setFriendsClientForTests(client: SupabaseClient | null | undefined): void {
  service = client === undefined ? undefined : client ? createFriendsService({ client, isRestNow: () => isRestNow() }) : null;
}

/** Replace the service itself (tests only). */
export function setFriendsServiceForTests(s: FriendsService | null | undefined): void {
  service = s;
}
