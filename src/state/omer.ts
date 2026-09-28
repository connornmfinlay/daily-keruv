import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { omerKey } from '../lib/omer';

/** Which Omer nights I have counted. On-device only. */
export type OmerValues = {
  /** Keys from `omerKey(hebrewYear, night)`. */
  counted: Record<string, true>;
};

export type OmerStore = OmerValues & {
  markCounted: (year: number, night: number) => void;
};

export const OMER_STORAGE_KEY = 'daily-keruv/omer';

export const useOmer = create<OmerStore>()(
  persist(
    (set) => ({
      counted: {},
      markCounted: (year, night) =>
        set((s) => ({ counted: { ...s.counted, [omerKey(year, night)]: true } })),
    }),
    {
      name: OMER_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ counted }): OmerValues => ({ counted }),
    },
  ),
);
