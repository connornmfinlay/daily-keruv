import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { civilDay } from '../lib/time';
import { syncCalendar } from '../lib/streakSync';
import { connectStreakSync, type PartnerSync, type SyncInfo, type SyncStatus } from '../services/partnerSync';
import { isRestNow } from './restGuard';
import { useSettings } from './settings';

/** How often to sync while the app is open and in the foreground. */
export const SYNC_INTERVAL_MS = 5 * 60 * 1000;

export const PARTNER_STORAGE_KEY = 'daily-keruv/partner';

/** What this device knows about the couple (kept on-device). */
export type PartnerStore = SyncInfo & {
  /** Merge what a sync learned (unknown fields are left as they are). */
  applyInfo: (info: Partial<SyncInfo>) => void;
  /** Whether nudges between partners are sent and shown (Settings → Partner). */
  nudgesEnabled: boolean;
  setNudgesEnabled: (enabled: boolean) => void;
};

const initialInfo: SyncInfo = {
  paired: false,
  myLastDay: null,
  partnerLastDay: null,
  syncedAt: null,
  nudge: null,
  lastNudgeDay: null,
  partnerName: null,
  partnerId: null,
};

export const usePartner = create<PartnerStore>()(
  persist(
    (set) => ({
      ...initialInfo,
      applyInfo: (info) => set(info),
      nudgesEnabled: true,
      setNudgesEnabled: (nudgesEnabled) => set(nudgesEnabled ? { nudgesEnabled } : { nudgesEnabled, nudge: null }),
    }),
    {
      name: PARTNER_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): SyncInfo & { nudgesEnabled: boolean } => ({
        paired: s.paired,
        myLastDay: s.myLastDay,
        partnerLastDay: s.partnerLastDay,
        syncedAt: s.syncedAt,
        nudge: s.nudge,
        lastNudgeDay: s.lastNudgeDay,
        partnerName: s.partnerName,
        partnerId: s.partnerId,
        nudgesEnabled: s.nudgesEnabled,
      }),
    },
  ),
);

/** undefined = not started yet; null = sync is not configured (solo mode). */
let partnerSync: PartnerSync | null | undefined;

/** Calendar for replaying the joint log, from the saved location (none: nothing to rebuild). */
function calendarFromSettings(fromDay: string) {
  const { location, candleLightingMinutes, havdalahMinutes } = useSettings.getState();
  return location ? syncCalendar(fromDay, new Date(), location, { candleLightingMinutes, havdalahMinutes }) : null;
}

/** Today's civil date in the saved location's zone (the device zone without one). */
function todayFromSettings(): string {
  return civilDay(new Date(), useSettings.getState().location?.timeZone);
}

/**
 * Connects partner sync to the streak store once, at app start. `client` is for tests:
 * by default the Supabase client comes from the env config (none: solo mode).
 */
export function startPartnerSync(client?: SupabaseClient | null): PartnerSync | null {
  if (partnerSync === undefined) {
    partnerSync = connectStreakSync({
      client,
      isRestNow: () => isRestNow(),
      calendar: calendarFromSettings,
      today: todayFromSettings,
      nudgesEnabled: () => usePartner.getState().nudgesEnabled,
      onInfo: (info) => usePartner.getState().applyInfo(info),
    });
  }
  return partnerSync;
}

/** The running partner sync, or null when not configured. */
export function getPartnerSync(): PartnerSync | null {
  return partnerSync === undefined ? startPartnerSync() : partnerSync;
}

/** Replace the running sync (tests only); undefined resets to "not started". */
export function setPartnerSyncForTests(sync: PartnerSync | null | undefined): void {
  partnerSync = sync;
}

/** Sync now if configured. Never uses the network during a rest window (checked by the service). */
export function syncPartnerNow(): Promise<SyncStatus> {
  const sync = getPartnerSync();
  return sync ? sync.syncNow() : Promise.resolve('disabled');
}

/** A light periodic sync while the app is in the foreground. Returns a stop function. */
export function startSyncInterval(ms: number = SYNC_INTERVAL_MS): () => void {
  const timer = setInterval(() => {
    if (AppState.currentState === 'active') void syncPartnerNow();
  }, ms);
  return () => clearInterval(timer);
}

/** Who has completed `today`, from the last sync plus this device's own completions. */
export function completedToday(
  s: Pick<SyncInfo, 'myLastDay' | 'partnerLastDay'>,
  today: string,
): { me: boolean; partner: boolean } {
  return {
    me: s.myLastDay !== null && s.myLastDay >= today,
    partner: s.partnerLastDay !== null && s.partnerLastDay >= today,
  };
}
