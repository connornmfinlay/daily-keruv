import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Home checklist ticks stay on-device. They are never synced and never earn XP. */
export type HomeChecklistValues = {
  done: Record<string, true>;
};

export type HomeChecklistStore = HomeChecklistValues & {
  toggle: (itemId: string) => void;
  reset: () => void;
};

export const HOME_CHECKLIST_STORAGE_KEY = 'daily-keruv/home-checklist';

export const useHomeChecklist = create<HomeChecklistStore>()(
  persist(
    (set) => ({
      done: {},
      toggle: (itemId) =>
        set((s) => {
          const done = { ...s.done };
          if (done[itemId]) delete done[itemId];
          else done[itemId] = true;
          return { done };
        }),
      reset: () => set({ done: {} }),
    }),
    {
      name: HOME_CHECKLIST_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ done }): HomeChecklistValues => ({ done }),
    },
  ),
);
