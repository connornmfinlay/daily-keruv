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

export const useStreak = create<StreakStore>()(
  persist(
    (set, get) => ({
      ...initialStreak,
      lastSeen: null,
      dispatch: (event, ctx) => {
        if (ctx) lastContext = ctx;
        set(reduce(streakValues(get()), event, lastContext));
        eventListener?.(event);
      },
      setLastSeen: (lastSeen) => set({ lastSeen }),
      applyRebuilt: (state) => set(streakValues(state)),
    }),
    {
      name: STREAK_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): Persisted => ({ ...streakValues(s), lastSeen: s.lastSeen }),
    },
  ),
);
