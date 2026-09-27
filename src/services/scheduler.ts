// Schedules the planned reminders as local notifications on the device.
// Everything is calculated locally; nothing is sent to a server.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Loc } from '../lib/calendar';
import { planNotifications, type NotificationPrefs } from '../lib/notifications';
import type { RestOpts } from '../lib/shabbat';

/** iOS keeps at most 64 pending local notifications; stay safely under it. */
export const MAX_SCHEDULED = 60;
/** How many days ahead to schedule; re-run on each app open to roll forward. */
export const PLAN_DAYS = 7;

export type RescheduleInput = {
  prefs: NotificationPrefs;
  location: Loc | null;
  restOpts: RestOpts;
  /** Translates a string key into the user's language. */
  t: (key: string) => string;
  now?: Date;
};

async function ensurePermission(t: RescheduleInput['t']): Promise<boolean> {
  // Android 13+ needs a channel before it will show the permission prompt.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: t('notifications.channel'),
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

async function run({ prefs, location, restOpts, t, now = new Date() }: RescheduleInput) {
  const wanted = prefs.reminders.some((r) => r.enabled);
  // Without a location the Shabbat / Yom Tov window is unknown, so nothing is scheduled.
  if (!wanted || !location) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    return 0;
  }
  if (!(await ensurePermission(t))) return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const planned = planNotifications(prefs, now, PLAN_DAYS, location, restOpts).slice(
    0,
    MAX_SCHEDULED,
  );
  for (const item of planned) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: t('notifications.appName'),
        body: t(item.titleKey ?? `notifications.${item.kind}`),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: item.fireAt,
        channelId: 'reminders',
      },
    });
  }
  return planned.length;
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Cancels the app's scheduled notifications and schedules the next `PLAN_DAYS` days
 * (at most `MAX_SCHEDULED`). Calls are serialised so overlapping runs cannot interleave.
 * Resolves to the number scheduled.
 */
export function rescheduleNotifications(input: RescheduleInput): Promise<number> {
  const next = queue.then(() => run(input));
  queue = next.catch(() => undefined);
  return next;
}
