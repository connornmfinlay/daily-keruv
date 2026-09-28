import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { JournalEntry, JournalKind } from '../lib/journal';

/**
 * Private reflections. Stored only in this device's AsyncStorage: never synced with the
 * partner, never sent anywhere. Writing earns no XP.
 */
export type JournalValues = {
  entries: JournalEntry[];
};

export type JournalStore = JournalValues & {
  /** Adds an entry; blank text is ignored. Returns the new id, or null if nothing was saved. */
  add: (entry: { date: string; kind: JournalKind; refId: string; text: string }) => string | null;
  update: (id: string, text: string) => void;
  remove: (id: string) => void;
  /** Wipes every entry. */
  clear: () => void;
};

export const JOURNAL_STORAGE_KEY = 'daily-keruv/journal';

let counter = 0;
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

export const useJournal = create<JournalStore>()(
  persist(
    (set) => ({
      entries: [],
      add: ({ date, kind, refId, text }) => {
        const trimmed = text.trim();
        if (!trimmed) return null;
        const id = newId();
        set((s) => ({ entries: [...s.entries, { id, date, kind, refId, text: trimmed }] }));
        return id;
      },
      update: (id, text) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, text: trimmed } : e)) }));
      },
      remove: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
      clear: () => set({ entries: [] }),
    }),
    {
      name: JOURNAL_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ entries }): JournalValues => ({ entries }),
    },
  ),
);
