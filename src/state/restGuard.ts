import { isInRestWindow } from '../lib/shabbat';
import { useSettings } from './settings';

/**
 * Network guard for services: true during Shabbat / Yom Tov at the user's location.
 * Worked out locally. Without a location there is no rest window (as in useAppLifecycle).
 */
export function isRestNow(now: Date = new Date()): boolean {
  const { location, candleLightingMinutes, havdalahMinutes } = useSettings.getState();
  if (!location) return false;
  return isInRestWindow(now, location, { candleLightingMinutes, havdalahMinutes }) !== null;
}
