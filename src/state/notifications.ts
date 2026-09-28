import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  defaultPrefs,
  type NotificationPrefs,
  type Reminder,
  type ReminderTime,
} from '../lib/notifications';

export type NotificationPrefsState = {
  prefs: NotificationPrefs;
  setEnabled: (id: string, enabled: boolean) => void;
  setDays: (id: string, days: number[]) => void;
  setTime: (id: string, at: ReminderTime) => void;
  setQuietHours: (quietHours: NotificationPrefs['quietHours']) => void;
  reset: () => void;
};

export const NOTIFICATIONS_STORAGE_KEY = 'daily-keruv/notifications';

/**
 * Stored prefs win over the defaults, but default reminders added since they were saved
 * (e.g. the Omer reminder) are appended so existing users get them too.
 */
export function mergePersistedPrefs<T extends { prefs: NotificationPrefs }>(
  persisted: unknown,
  current: T,
): T {
  const stored = (persisted as { prefs?: NotificationPrefs } | null | undefined)?.prefs;
  if (!stored || !Array.isArray(stored.reminders)) return current;
  const have = new Set(stored.reminders.map((r) => r.id));
  const added = current.prefs.reminders.filter((r) => !have.has(r.id));
  return { ...current, prefs: { ...stored, reminders: [...stored.reminders, ...added] } };
}

export const useNotificationPrefs = create<NotificationPrefsState>()(
  persist(
    (set) => {
      const update = (id: string, patch: Partial<Reminder>) =>
        set(({ prefs }) => ({
          prefs: {
            ...prefs,
            reminders: prefs.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
          },
        }));
      return {
        prefs: defaultPrefs(),
        setEnabled: (id, enabled) => update(id, { enabled }),
        setDays: (id, days) => update(id, { days: [...new Set(days)].sort((a, b) => a - b) }),
        setTime: (id, at) => update(id, { at }),
        setQuietHours: (quietHours) => set(({ prefs }) => ({ prefs: { ...prefs, quietHours } })),
        reset: () => set({ prefs: defaultPrefs() }),
      };
    },
    {
      name: NOTIFICATIONS_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ prefs }) => ({ prefs }),
      merge: mergePersistedPrefs,
    },
  ),
);
