import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  initialStreak,
  reduce,
  type StreakContext,
  type StreakEvent,
  type StreakState,
} from '../lib/streak';
import { STREAK_MILESTONE_BONUS, type ProgressAction } from '../lib/progress';
import { useProgress } from './progress';

export type StreakStore = StreakState & {
  /** Last time the app was seen in the foreground (ISO string), for Shabbat / day rollover. */
  lastSeen: string | null;
  /**
   * Apply an event via the pure engine. A given `ctx` is remembered and reused by later
   * calls without one (e.g. marking today done), so rest days are not counted as missed.
   */
  dispatch: (event: StreakEvent, ctx?: StreakContext) => void;
  setLastSeen: (lastSeen: string) => void;
  /** Replace the engine values with a joint streak rebuilt from the synced log (when paired). */
  applyRebuilt: (state: StreakState) => void;
};

/** Called for every dispatched event, e.g. so partner sync can queue this device's events. */
export type StreakEventListener = (event: StreakEvent) => void;

type Persisted = StreakState & { lastSeen: string | null };

export const STREAK_STORAGE_KEY = 'daily-keruv/streak';

let lastContext: StreakContext = { restDays: new Set() };
let eventListener: StreakEventListener | null = null;

/** Register (or clear, with null) the single listener for dispatched events. */
export function setStreakEventListener(listener: StreakEventListener | null): void {
  eventListener = listener;
}

/** The plain engine values of the store (no actions, no lastSeen). */
export function streakValues(s: StreakState): StreakState {
  return {
    current: s.current,
    best: s.best,
    lastCountedDay: s.lastCountedDay,
    graceUsedWeek: s.graceUsedWeek,
    shabbatotKept: s.shabbatotKept,
    brokenOnRestWindowIds: s.brokenOnRestWindowIds,
    countedRestWindowIds: s.countedRestWindowIds,
  };
}

const MILESTONES = Object.keys(STREAK_MILESTONE_BONUS).map(Number);

/**
 * Progress rewards for a streak change: a milestone when the streak first reaches 7/30/100/365,
 * and `shabbatKept` for each newly counted rest window (keyed by the window id, so once each).
 */
export function streakRewards(
  before: StreakState,
  after: StreakState,
): { action: ProgressAction; dayKey: string }[] {
  const out: { action: ProgressAction; dayKey: string }[] = [];
  for (const days of MILESTONES) {
    if (before.current < days && after.current >= days) {
      out.push({ action: { type: 'streakMilestone', days }, dayKey: after.lastCountedDay ?? '' });
    }
  }
  for (const id of after.countedRestWindowIds) {
    if (!before.countedRestWindowIds.includes(id)) out.push({ action: { type: 'shabbatKept' }, dayKey: id });
  }
  return out;
}

function awardRewards(before: StreakState, after: StreakState): void {
  const { recordAction } = useProgress.getState();
  for (const r of streakRewards(before, after)) recordAction(r.action, r.dayKey);
}

export const useStreak = create<StreakStore>()(
  persist(
    (set, get) => ({
      ...initialStreak,
      lastSeen: null,
      dispatch: (event, ctx) => {
        if (ctx) lastContext = ctx;
        const before = streakValues(get());
        const after = reduce(before, event, lastContext);
        set(after);
        awardRewards(before, after);
        eventListener?.(event);
      },
      setLastSeen: (lastSeen) => set({ lastSeen }),
      applyRebuilt: (state) => {
        const before = streakValues(get());
        const after = streakValues(state);
        set(after);
        awardRewards(before, after);
      },
    }),
    {
      name: STREAK_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): Persisted => ({ ...streakValues(s), lastSeen: s.lastSeen }),
    },
  ),
);
