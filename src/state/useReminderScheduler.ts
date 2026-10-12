import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import i18n from '../i18n';
import { privateReminders as buildPrivateReminders } from '../lib/familyPurity';
import { RECAP_ROUTE, rescheduleNotifications } from '../services/scheduler';
import { useFamilyPurity } from './familyPurity';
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
  // The private helper is read only while it is switched on; when off, nothing of it is scheduled
  // and the next run cancels whatever was scheduled before.
  const familyOn = useSettings((s) => s.familyPurityEnabled);
  const familyLoaded = useFamilyPurity((s) => s.loaded);
  const familyRules = useFamilyPurity((s) => s.reminders);
  const familyEntries = useFamilyPurity((s) => s.entries);
  useEffect(() => {
    if (hydrated && familyOn && !familyLoaded) void useFamilyPurity.getState().load();
  }, [hydrated, familyOn, familyLoaded]);
  const privateReminders = useMemo(
    () =>
      buildPrivateReminders(familyOn && familyLoaded, familyRules, familyEntries, location, {
        candleLightingMinutes,
        havdalahMinutes,
      }),
    [familyOn, familyLoaded, familyRules, familyEntries, location, candleLightingMinutes, havdalahMinutes],
  );

  useEffect(() => {
    if (!hydrated || !active) return;
    const run = () => {
      rescheduleNotifications({
        prefs,
        privateReminders,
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
    privateReminders,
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

// expo-notifications has no notification responses on web (it throws), so use a stand-in there.
const useLastNotificationResponse =
  Platform.OS === 'web' ? () => null : Notifications.useLastNotificationResponse;

/** Opens the weekly recap when the pre-Shabbat notification is tapped (once per tap). */
function useOpenRecapFromNotification(active: boolean): void {
  const router = useRouter();
  const response = useLastNotificationResponse();
  const handled = useRef<unknown>(null);
  useEffect(() => {
    if (!active || !response || handled.current === response) return;
    handled.current = response;
    if (response.notification.request.content.data?.route === RECAP_ROUTE) router.push(RECAP_ROUTE);
  }, [active, response, router]);
}
