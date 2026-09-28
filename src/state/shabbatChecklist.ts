import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Checklist ticks stay on-device, for one Shabbat at a time. */
export type ShabbatChecklistValues = {
  /** The Shabbat the ticks belong to (see `checklistWeekKey`). */
  weekKey: string | null;
  done: Record<string, true>;
};

export type ShabbatChecklistStore = ShabbatChecklistValues & {
  /** Tick or untick an item for `weekKey`; ticks left from another week are cleared first. */
  toggle: (weekKey: string, itemId: string) => void;
  reset: (weekKey: string) => void;
};

export const SHABBAT_CHECKLIST_STORAGE_KEY = 'daily-keruv/shabbat-checklist';

export const useShabbatChecklist = create<ShabbatChecklistStore>()(
  persist(
    (set) => ({
      weekKey: null,
      done: {},
      toggle: (weekKey, itemId) =>
        set((s) => {
          const done = { ...(s.weekKey === weekKey ? s.done : {}) };
          if (done[itemId]) delete done[itemId];
          else done[itemId] = true;
          return { weekKey, done };
        }),
      reset: (weekKey) => set({ weekKey, done: {} }),
    }),
    {
      name: SHABBAT_CHECKLIST_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ weekKey, done }): ShabbatChecklistValues => ({ weekKey, done }),
    },
  ),
);
