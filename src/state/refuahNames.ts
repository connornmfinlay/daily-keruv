import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { RefuahEntry } from '../lib/refuah';

/**
 * Names of people to pray for in the Healing blessing. Stored only in this device's
 * AsyncStorage: never synced with the partner, never sent anywhere.
 */
export type RefuahNamesStore = {
  entries: RefuahEntry[];
  /** Adds an entry (active); a blank name is ignored. Returns the new id, or null. */
  add: (entry: Omit<RefuahEntry, 'id' | 'active'>) => string | null;
  update: (id: string, entry: Omit<RefuahEntry, 'id' | 'active'>) => void;
  remove: (id: string) => void;
  toggleActive: (id: string) => void;
};

export const REFUAH_NAMES_STORAGE_KEY = 'daily-keruv/refuah-names';

let counter = 0;
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

export const useRefuahNames = create<RefuahNamesStore>()(
  persist(
    (set) => ({
      entries: [],
      add: (entry) => {
        const name = entry.name.trim();
        if (!name) return null;
        const id = newId();
        const parentName = entry.parentName.trim();
        set((s) => ({ entries: [...s.entries, { ...entry, name, parentName, id, active: true }] }));
        return id;
      },
      update: (id, entry) => {
        const name = entry.name.trim();
        if (!name) return;
        const parentName = entry.parentName.trim();
        set((s) => ({
          entries: s.entries.map((e) => (e.id === id ? { ...e, ...entry, name, parentName } : e)),
        }));
      },
      remove: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
      toggleActive: (id) =>
        set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, active: !e.active } : e)) })),
    }),
    {
      name: REFUAH_NAMES_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ entries }) => ({ entries }),
    },
  ),
);
