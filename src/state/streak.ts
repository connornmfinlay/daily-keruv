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
  /** Apply an event via the pure engine. Rest days default to none until Shabbat detection is wired. */
  dispatch: (event: StreakEvent, ctx?: StreakContext) => void;
};

export const STREAK_STORAGE_KEY = 'daily-keruv/streak';

const NO_REST_DAYS: StreakContext = { restDays: new Set() };

function values(s: StreakState): StreakState {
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
      dispatch: (event, ctx = NO_REST_DAYS) => set(reduce(values(get()), event, ctx)),
    }),
    {
      name: STREAK_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): StreakState => values(s),
    },
  ),
);
