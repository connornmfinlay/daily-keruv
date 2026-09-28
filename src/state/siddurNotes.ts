import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SiddurSectionId } from '../lib/siddur';

/** Which inline kavanah notes the reader has collapsed (open by default). On-device only. */
export type SiddurNotesStore = {
  collapsed: SiddurSectionId[];
  toggle: (id: SiddurSectionId) => void;
};

export const SIDDUR_NOTES_STORAGE_KEY = 'daily-keruv/siddur-notes';

export const useSiddurNotes = create<SiddurNotesStore>()(
  persist(
    (set, get) => ({
      collapsed: [],
      toggle: (id) => {
        const { collapsed } = get();
        set({ collapsed: collapsed.includes(id) ? collapsed.filter((c) => c !== id) : [...collapsed, id] });
      },
    }),
    {
      name: SIDDUR_NOTES_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ collapsed: s.collapsed }),
    },
  ),
);
