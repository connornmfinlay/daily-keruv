import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { eventsForAppOpen } from '../lib/lifecycle';
import type { RestWindow } from '../lib/shabbat';
import { startSyncInterval, syncPartnerNow } from './partner';
import { syncProfileNow } from './profile';
import { refreshFriends } from './friends';
import { startProgressPush, syncProgressNow } from './progressShare';
import { syncSharedNotesNow } from './sharedNotes';
import { useSettings } from './settings';
import { streakValues, useStreak } from './streak';

/** The rest window in effect at the last check (not persisted). */
const useRestWindow = create<{ window: RestWindow | null }>(() => ({ window: null }));
const setRestWindow = (window: RestWindow | null) => useRestWindow.setState({ window });

function bothHydrated(): boolean {
  return useStreak.persist.hasHydrated() && useSettings.persist.hasHydrated();
}

/** True once the persisted streak and settings stores have loaded from storage. */
function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(bothHydrated);
  useEffect(() => {
    const check = () => setHydrated(bothHydrated());
    const unsubs = [
      useStreak.persist.onFinishHydration(check),
      useSettings.persist.onFinishHydration(check),
    ];
    check();
    return () => unsubs.forEach((u) => u());
  }, []);
  return hydrated;
}

/**
 * Applies the Shabbat / Yom Tov rule and day rollover on mount and whenever the app
 * returns to the foreground. Everything is computed locally. Outside a rest window it then
 * syncs with the partner (pushing any Shabbat opens after havdalah) and every few minutes.
 * Returns the rest window in effect now (the app should show only the rest screen), or null.
 */
export function useAppLifecycle(): RestWindow | null {
  const location = useSettings((s) => s.location);
  const candleLightingMinutes = useSettings((s) => s.candleLightingMinutes);
  const havdalahMinutes = useSettings((s) => s.havdalahMinutes);
  const hydrated = useHydrated();
  const restWindow = useRestWindow((s) => s.window);

  const onOpen = useCallback(() => {
    // Without a location there is no rest window to compute: the rule is not applied.
    if (!location) {
      setRestWindow(null);
      void syncPartnerNow();
      void syncSharedNotesNow();
      void syncProfileNow();
      void syncProgressNow();
      void refreshFriends();
      return;
    }
    const now = new Date();
    const store = useStreak.getState();
    const { events, restDays, restWindow: current } = eventsForAppOpen(
      now,
      store.lastSeen ? new Date(store.lastSeen) : null,
      location,
      { candleLightingMinutes, havdalahMinutes },
      streakValues(store),
    );
    const ctx = { restDays };
    for (const event of events) store.dispatch(event, ctx);
    store.setLastSeen(now.toISOString());
    setRestWindow(current);
    if (!current) {
      void syncPartnerNow();
      void syncSharedNotesNow();
      void syncProfileNow();
      void syncProgressNow();
      void refreshFriends();
    }
  }, [location, candleLightingMinutes, havdalahMinutes]);

  useEffect(() => {
    if (!hydrated) return;
    onOpen();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') onOpen();
    });
    return () => sub.remove();
  }, [hydrated, onOpen]);

  // Push streak / XP changes to friends (debounced); the service itself skips rest windows.
  useEffect(() => {
    if (!hydrated) return;
    return startProgressPush();
  }, [hydrated]);

  // A light periodic sync while open, paused during a rest window.
  useEffect(() => {
    if (!hydrated || restWindow) return;
    return startSyncInterval();
  }, [hydrated, restWindow]);

  // If the app stays open until havdalah, re-check when the window ends.
  useEffect(() => {
    if (!restWindow) return;
    const ms = Math.max(0, restWindow.end.getTime() - Date.now()) + 1000;
    const timer = setTimeout(onOpen, ms);
    return () => clearTimeout(timer);
  }, [restWindow, onOpen]);

  return restWindow;
}
