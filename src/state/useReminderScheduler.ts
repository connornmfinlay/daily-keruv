import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import i18n from '../i18n';
import { rescheduleNotifications } from '../services/scheduler';
import { useNotificationPrefs } from './notifications';
import { useSettings } from './settings';

function bothHydrated(): boolean {
  return useNotificationPrefs.persist.hasHydrated() && useSettings.persist.hasHydrated();
}

function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(bothHydrated);
  useEffect(() => {
    const check = () => setHydrated(bothHydrated());
    const unsubs = [
      useNotificationPrefs.persist.onFinishHydration(check),
      useSettings.persist.onFinishHydration(check),
    ];
    check();
    return () => unsubs.forEach((u) => u());
  }, []);
  return hydrated;
}

/**
 * Re-plans the local reminder notifications on app open (and return to foreground) and
 * whenever the reminder prefs, location, tradition, language or Shabbat times change.
 * Pass `active = false` to skip (e.g. during Shabbat / Yom Tov).
 */
export function useReminderScheduler(active: boolean): void {
  const hydrated = useHydrated();
  const prefs = useNotificationPrefs((s) => s.prefs);
  const location = useSettings((s) => s.location);
  const tradition = useSettings((s) => s.tradition);
  const language = useSettings((s) => s.language);
  const candleLightingMinutes = useSettings((s) => s.candleLightingMinutes);
  const havdalahMinutes = useSettings((s) => s.havdalahMinutes);

  useEffect(() => {
    if (!hydrated || !active) return;
    const run = () => {
      rescheduleNotifications({
        prefs,
        location,
        restOpts: { candleLightingMinutes, havdalahMinutes },
        t: (key, params) => i18n.t(key, { ...params, lng: language }),
        lang: language,
      }).catch((e: unknown) => console.warn('Could not schedule reminders', e));
    };
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => sub.remove();
    // `tradition` is a dependency so a tradition change re-plans (content may differ).
  }, [hydrated, active, prefs, location, tradition, language, candleLightingMinutes, havdalahMinutes]);
}
