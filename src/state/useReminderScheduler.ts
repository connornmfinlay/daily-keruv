import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import i18n from '../i18n';
import { RECAP_ROUTE, rescheduleNotifications } from '../services/scheduler';
import { useNotificationPrefs } from './notifications';
import { usePersonalDates } from './personalDates';
import { useSettings } from './settings';

function bothHydrated(): boolean {
  return (
    useNotificationPrefs.persist.hasHydrated() &&
    useSettings.persist.hasHydrated() &&
    usePersonalDates.persist.hasHydrated()
  );
}

function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(bothHydrated);
  useEffect(() => {
    const check = () => setHydrated(bothHydrated());
    const unsubs = [
      useNotificationPrefs.persist.onFinishHydration(check),
      useSettings.persist.onFinishHydration(check),
      usePersonalDates.persist.onFinishHydration(check),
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
  useOpenRecapFromNotification(active);
  const hydrated = useHydrated();
  const prefs = useNotificationPrefs((s) => s.prefs);
  const location = useSettings((s) => s.location);
  const tradition = useSettings((s) => s.tradition);
  const language = useSettings((s) => s.language);
  const candleLightingMinutes = useSettings((s) => s.candleLightingMinutes);
  const havdalahMinutes = useSettings((s) => s.havdalahMinutes);
  const dates = usePersonalDates((s) => s.entries);
  const datesOn = usePersonalDates((s) => s.remindersEnabled);
  const genericNames = usePersonalDates((s) => s.genericNotifications);

  useEffect(() => {
    if (!hydrated || !active) return;
    const run = () => {
      rescheduleNotifications({
        prefs,
        location,
        restOpts: { candleLightingMinutes, havdalahMinutes },
        t: (key, params) => i18n.t(key, { ...params, lng: language }),
        lang: language,
        // Saved dates stay on this device; names are hidden in notification text by default.
        personal: {
          entries: datesOn ? dates : [],
          nameFor: (e) => (genericNames ? i18n.t('personalDates.someoneDear', { lng: language }) : e.name),
        },
      }).catch((e: unknown) => console.warn('Could not schedule reminders', e));
    };
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => sub.remove();
    // `tradition` is a dependency so a tradition change re-plans (content may differ).
  }, [
    hydrated,
    active,
    prefs,
    location,
    tradition,
    language,
    candleLightingMinutes,
    havdalahMinutes,
    dates,
    datesOn,
    genericNames,
  ]);
}

/** Opens the weekly recap when the pre-Shabbat notification is tapped (once per tap). */
function useOpenRecapFromNotification(active: boolean): void {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<unknown>(null);
  useEffect(() => {
    if (!active || !response || handled.current === response) return;
    handled.current = response;
    if (response.notification.request.content.data?.route === RECAP_ROUTE) router.push(RECAP_ROUTE);
  }, [active, response, router]);
}
