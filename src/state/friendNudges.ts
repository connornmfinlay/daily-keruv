import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { markSeen, type NudgeKind } from '../lib/nudges';
import { pickFriendIncoming } from '../lib/friendNudges';
import { civilDay } from '../lib/time';
import {
  createFriendNudgesService,
  type FriendNudge,
  type FriendNudgeSend,
  type FriendNudgesService,
} from '../services/friendNudges';
import { appSupabase } from '../services/partnerSync';
import { isRestNow } from './restGuard';
import { useSettings } from './settings';

export const FRIEND_NUDGES_STORAGE_KEY = 'daily-keruv/friend-nudges';

type State = {
  /** Friend id -> the civil day I last nudged them (the one-a-day limit, cached). */
  sent: Record<string, string>;
  /** Received nudges not yet dismissed. */
  incoming: FriendNudge[];
  /** Ids of dismissed nudges. */
  seen: string[];
};

export const useFriendNudges = create<State>()(
  persist(() => ({ sent: {}, incoming: [], seen: [] }) as State, {
    name: FRIEND_NUDGES_STORAGE_KEY,
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

function today(): string {
  return civilDay(new Date(), useSettings.getState().location?.timeZone);
}

/** undefined = not started yet; null = sync is not configured (solo mode). */
let service: FriendNudgesService | null | undefined;

function make(client: SupabaseClient | null): FriendNudgesService | null {
  return client
    ? createFriendNudgesService({ client, isRestNow: () => isRestNow(), today })
    : null;
}

export function getFriendNudgesService(): FriendNudgesService | null {
  if (service === undefined) service = make(appSupabase());
  return service;
}

/** Whether I already nudged this friend today. */
export function sentToday(
  sent: Record<string, string>,
  friendId: string,
): boolean {
  return (sent[friendId] ?? '') >= today();
}

/** Send a nudge to a friend; records the day so the button stays quiet. Never in a rest window. */
export async function sendFriendNudge(
  friendId: string,
  kind: NudgeKind,
): Promise<FriendNudgeSend> {
  const s = getFriendNudgesService();
  if (!s) return { ok: false, error: 'disabled' };
  if (sentToday(useFriendNudges.getState().sent, friendId))
    return { ok: false, error: 'limit' };
  const result = await s.send(friendId, kind);
  if (result.ok || result.error === 'limit') {
    useFriendNudges.setState((st) => ({
      sent: { ...st.sent, [friendId]: today() },
    }));
  }
  return result;
}

/** Pull received nudges (and today's sends); keeps the cache on failure. Never in a rest window. */
export async function refreshFriendNudges(friendIds: string[]): Promise<void> {
  const s = getFriendNudgesService();
  if (!s || isRestNow()) return;
  const [pulled, sent] = await Promise.all([s.pull(), s.sentToday()]);
  useFriendNudges.setState((st) => {
    const next: Partial<State> = {};
    if (pulled)
      next.incoming = pickFriendIncoming(pulled, {
        friendIds,
        seen: st.seen,
        today: today(),
      });
    if (sent) {
      const day = today();
      next.sent = {
        ...Object.fromEntries(
          Object.entries(st.sent).filter(([, d]) => d !== day),
        ),
        ...Object.fromEntries(sent.map((id) => [id, day])),
      };
    }
    return next;
  });
}

/** Mark a received nudge as seen. */
export function dismissFriendNudge(id: string): void {
  useFriendNudges.setState((st) => ({
    seen: markSeen(st.seen, id),
    incoming: st.incoming.filter((n) => n.id !== id),
  }));
}

/** Replace the service itself (tests only). */
export function setFriendNudgesServiceForTests(
  s: FriendNudgesService | null | undefined,
): void {
  service = s;
}
