import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Holiday prep ticks stay on-device. Each tick is keyed by holiday, Hebrew year and item
 * (`<id>:<year>:<n>`), so a new year starts fresh; ticks from older years are dropped.
 */
export type HolidayChecklistValues = {
  done: Record<string, true>;
};

export type HolidayChecklistStore = HolidayChecklistValues & {
  /** Tick or untick item `n` of the holiday/year `yearKey` (see `prepYearKey`). */
  toggle: (yearKey: string, n: number) => void;
};

export const HOLIDAY_CHECKLIST_STORAGE_KEY = 'daily-keruv/holiday-checklist';

export const holidayTickKey = (yearKey: string, n: number) => `${yearKey}:${n}`;

/** The Hebrew year is the second `:`-separated part of a tick key. */
const yearOf = (key: string) => Number(key.split(':')[1]);

export const useHolidayChecklist = create<HolidayChecklistStore>()(
  persist(
    (set) => ({
      done: {},
      toggle: (yearKey, n) =>
        set((s) => {
          const year = yearOf(yearKey);
          const done: Record<string, true> = {};
          for (const k of Object.keys(s.done)) if (yearOf(k) >= year) done[k] = true;
          const key = holidayTickKey(yearKey, n);
          if (done[key]) delete done[key];
          else done[key] = true;
          return { done };
        }),
    }),
    {
      name: HOLIDAY_CHECKLIST_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ done }): HolidayChecklistValues => ({ done }),
    },
  ),
);
