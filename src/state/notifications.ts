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
    },
  ),
);
