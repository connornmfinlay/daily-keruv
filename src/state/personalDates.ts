import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { PersonalDate } from '../lib/personalDates';

/**
 * The user's saved dates (yahrzeits, Hebrew birthdays, the keruv anniversary). Stored only in
 * this device's AsyncStorage: never synced with the partner, never sent anywhere. Saving a
 * date earns no XP.
 */
export type PersonalDatesValues = {
  entries: PersonalDate[];
  /** Notification text says "someone dear" instead of the name (the default). */
  genericNotifications: boolean;
  remindersEnabled: boolean;
};

export type PersonalDatesStore = PersonalDatesValues & {
  /** Adds an entry; a blank name is ignored. Returns the new id, or null if nothing was saved. */
  add: (entry: Omit<PersonalDate, 'id'>) => string | null;
  update: (id: string, entry: Omit<PersonalDate, 'id'>) => void;
  remove: (id: string) => void;
  setGenericNotifications: (value: boolean) => void;
  setRemindersEnabled: (value: boolean) => void;
  /** Wipes every saved date. */
  clear: () => void;
};

export const PERSONAL_DATES_STORAGE_KEY = 'daily-keruv/personal-dates';

let counter = 0;
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

export const usePersonalDates = create<PersonalDatesStore>()(
  persist(
    (set) => ({
      entries: [],
      genericNotifications: true,
      remindersEnabled: true,
      add: (entry) => {
        const name = entry.name.trim();
        if (!name) return null;
        const id = newId();
        set((s) => ({ entries: [...s.entries, { ...entry, name, id }] }));
        return id;
      },
      update: (id, entry) => {
        const name = entry.name.trim();
        if (!name) return;
        set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...entry, name, id } : e)) }));
      },
      remove: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
      setGenericNotifications: (genericNotifications) => set({ genericNotifications }),
      setRemindersEnabled: (remindersEnabled) => set({ remindersEnabled }),
      clear: () => set({ entries: [] }),
    }),
    {
      name: PERSONAL_DATES_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ entries, genericNotifications, remindersEnabled }): PersonalDatesValues => ({
        entries,
        genericNotifications,
        remindersEnabled,
      }),
    },
  ),
);
