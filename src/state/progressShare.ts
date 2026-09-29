import type { SupabaseClient } from '@supabase/supabase-js';

import { levelFor } from '../lib/progress';
import { appSupabase } from '../services/partnerSync';
import {
  createProgressShareService,
  type FriendProgress,
  type ProgressShareService,
  type ProgressSummary,
  type ShareStatus,
} from '../services/progressShare';
import { useProgress } from './progress';
import { isRestNow } from './restGuard';
import { useSettings } from './settings';
import { useStreak } from './streak';

export const PUSH_DEBOUNCE_MS = 5000;

/** undefined = not started yet; null = sync is not configured (solo mode). */
let service: ProgressShareService | null | undefined;

export function getProgressShareService(): ProgressShareService | null {
  if (service === undefined) {
    const client = appSupabase();
    service = client ? createProgressShareService({ client, isRestNow: () => isRestNow() }) : null;
  }
  return service;
}

/** This user's summary: the only numbers that are ever shared. */
export function currentSummary(): ProgressSummary {
  const xp = useProgress.getState().progress.xp;
  const streak = useStreak.getState();
  return {
    streak: streak.current,
    level: levelFor(xp).index + 1,
    xp,
    shabbatot: streak.shabbatotKept,
  };
}

/** Send the summary if sharing is on, otherwise make sure the row is gone. Never in a rest window. */
export async function syncProgressNow(): Promise<ShareStatus> {
  const s = getProgressShareService();
  if (!s) return 'disabled';
  return useSettings.getState().shareProgress ? s.push(currentSummary()) : s.remove();
}

/** Turn sharing on or off. Off deletes this user's row from the server. */
export function setShareProgress(on: boolean): Promise<ShareStatus> {
  useSettings.getState().setShareProgress(on);
  return syncProgressNow();
}

/** Pull friends' summaries; null on any failure so the cached ones are kept. */
export async function pullFriendProgress(ids: string[]): Promise<Record<string, FriendProgress> | null> {
  const s = getProgressShareService();
  if (!s) return null;
  const res = await s.pull(ids);
  return res.status === 'ok' ? res.value : null;
}

/** Push after streak or XP changes, debounced. Returns a stop function. */
export function startProgressPush(): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const schedule = () => {
    if (!useSettings.getState().shareProgress) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void syncProgressNow();
    }, PUSH_DEBOUNCE_MS);
  };
  const unsubs = [
    useStreak.subscribe((s, prev) => {
      if (s.current !== prev.current || s.shabbatotKept !== prev.shabbatotKept) schedule();
    }),
    useProgress.subscribe((s, prev) => {
      if (s.progress.xp !== prev.progress.xp) schedule();
    }),
  ];
  return () => {
    if (timer) clearTimeout(timer);
    unsubs.forEach((u) => u());
  };
}

/** Replace the running service (tests only); a client creates one, undefined resets. */
export function setProgressShareClientForTests(client: SupabaseClient | null | undefined): void {
  service =
    client === undefined ? undefined : client ? createProgressShareService({ client, isRestNow: () => isRestNow() }) : null;
}

/** Replace the service itself (tests only). */
export function setProgressShareServiceForTests(s: ProgressShareService | null | undefined): void {
  service = s;
}
