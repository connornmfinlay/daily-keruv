// Schedules the planned reminders as local notifications on the device.
// Everything is calculated locally; nothing is sent to a server.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Lang, Loc } from '../lib/calendar';
import { holidayTitle } from '../lib/holidays';
import { opaqueId } from '../lib/familyPurity';
import {
  planNotifications,
  type NotificationPrefs,
  type PlannedNotification,
  type Reminder,
} from '../lib/notifications';
import { planPersonalReminders, type PersonalDate } from '../lib/personalDates';
import type { RestOpts } from '../lib/shabbat';

/** iOS keeps at most 64 pending local notifications; stay safely under it. */
export const MAX_SCHEDULED = 60;
/** Route carried in the pre-Shabbat notification's `data`, opened when it is tapped. */
export const RECAP_ROUTE = '/recap';
/** The Havdalah reminder opens Maariv, which ends with Havdalah at home after Shabbat... */
export const MAARIV_ROUTE = '/siddur/maariv';
/** ...or, after a weekday Yom Tov or Yom Kippur and after Tisha B'Av, the Havdalah page. */
export const HAVDALAH_ROUTE = '/siddur/havdalah';

/** Routes a tapped notification may open. */
export const NOTIFICATION_ROUTES: readonly string[] = [RECAP_ROUTE, MAARIV_ROUTE, HAVDALAH_ROUTE];

/** Saturday-night Havdalah reminders, whose Maariv ends with Havdalah (or, before Tisha B'Av, without it). */
const SATURDAY_NIGHT = new Set(['havdalah.shabbat', 'havdalah.yomKippurShabbat', 'havdalah.tishaBav']);
/** How many days ahead to schedule; re-run on each app open to roll forward. */
export const PLAN_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Keeps at most `cap` notifications, earliest first. Everything in the near-term window
 * (`PLAN_DAYS` from `now`) is kept before any long-lead reminder (such as the lulav prep), so
 * far-off reminders can never crowd out the coming week; they use whatever room is left.
 */
export function selectScheduled<T extends { fireAt: Date }>(
  planned: T[],
  now: Date,
  cap = MAX_SCHEDULED,
): T[] {
  const sorted = [...planned].sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
  const nearEnd = now.getTime() + PLAN_DAYS * DAY_MS;
  const near = sorted.filter((n) => n.fireAt.getTime() < nearEnd).slice(0, cap);
  const far = sorted.filter((n) => n.fireAt.getTime() >= nearEnd).slice(0, cap - near.length);
  return [...near, ...far];
}

export type RescheduleInput = {
  prefs: NotificationPrefs;
  /**
   * Private helper reminders (kind `private`), already empty when the helper is off. Their text is the
   * same neutral line for all of them and they carry no data.
   */
  privateReminders?: Reminder[];
  location: Loc | null;
  restOpts: RestOpts;
  /** Translates a string key into the user's language. */
  t: (key: string, params?: Record<string, string | number>) => string;
  /** Language for holiday names in the notification text; defaults to English. */
  lang?: Lang;
  /** Saved dates (yahrzeits, birthdays): planned here, on-device only. `nameFor` may hide names. */
  personal?: { entries: PersonalDate[]; nameFor: (entry: PersonalDate) => string };
  now?: Date;
};

async function ensurePermission(t: RescheduleInput['t'], withPrivate: boolean): Promise<boolean> {
  // Android 13+ needs a channel before it will show the permission prompt.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: t('notifications.channel'),
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    if (withPrivate) {
      // Hidden from the lock screen. The channel name is neutral too.
      await Notifications.setNotificationChannelAsync('private', {
        name: t('fp.notification.channel'),
        importance: Notifications.AndroidImportance.DEFAULT,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.SECRET,
      });
    }
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Swaps the planner's `holidayId` for the holiday's name in the user's language. */
function bodyParams(params: PlannedNotification['params'], lang: Lang) {
  if (!params) return undefined;
  const { holidayId, ...rest } = params;
  return holidayId === undefined ? rest : { ...rest, holiday: holidayTitle(String(holidayId), lang) };
}

async function run({
  prefs,
  privateReminders = [],
  location,
  restOpts,
  t,
  lang = 'en',
  personal,
  now = new Date(),
}: RescheduleInput) {
  const wanted =
    prefs.reminders.some((r) => r.enabled) || privateReminders.length > 0 || (personal?.entries.length ?? 0) > 0;
  // Without a location the Shabbat / Yom Tov window is unknown, so nothing is scheduled.
  if (!wanted || !location) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    return 0;
  }
  if (!(await ensurePermission(t, privateReminders.length > 0))) return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const all = { ...prefs, reminders: [...prefs.reminders, ...privateReminders] };
  const planned = selectScheduled(
    [
      ...planNotifications(all, now, PLAN_DAYS, location, restOpts),
      ...(personal
        ? planPersonalReminders(personal.entries, now, PLAN_DAYS, location, restOpts, {
            nameFor: personal.nameFor,
            quietHours: prefs.quietHours,
          })
        : []),
    ],
    now,
  );
  for (const item of planned) {
    if (item.kind === 'private') {
      // One neutral text for every private reminder: no dates, counts or feature words, and an
      // opaque identifier, so nothing can be inferred from the notification.
      await Notifications.scheduleNotificationAsync({
        identifier: opaqueId(`${item.reminderId}${item.fireAt.getTime()}`),
        content: { title: t('notifications.appName'), body: t('fp.notification.body'), data: {} },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: item.fireAt,
          channelId: 'private',
        },
      });
      continue;
    }
    await Notifications.scheduleNotificationAsync({
      content: {
        title: t('notifications.appName'),
        body: t(item.titleKey ?? `notifications.${item.kind}`, bodyParams(item.params, lang)),
        // The pre-Shabbat reminder opens the weekly recap when tapped.
        ...(item.kind === 'preShabbat' ? { data: { route: RECAP_ROUTE } } : {}),
        ...(item.kind === 'havdalah'
          ? { data: { route: SATURDAY_NIGHT.has(item.titleKey ?? '') ? MAARIV_ROUTE : HAVDALAH_ROUTE } }
          : {}),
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
