import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { deviceLanguage, type Language } from '../i18n/locale';
import type { BearingMode } from '../lib/jerusalem';
import type { ColorSchemePreference } from '../theme/resolve';

export type Tradition = 'ashkenazi' | 'sephardi';

export type Location = {
  name: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  elevation?: number;
  israel: boolean;
};

export type SettingsValues = {
  language: Language;
  themePref: ColorSchemePreference;
  tradition: Tradition;
  location: Location | null;
  /** Minutes before sunset for candle lighting. */
  candleLightingMinutes: number;
  /** Fixed minutes after sunset for havdalah; 0 means use tzeit hakochavim (sun 8.5° below horizon). */
  havdalahMinutes: number;
  /** Jerusalem compass direction: great-circle (shortest path, default) or rhumb line ("mizrach"). */
  compassMode: BearingMode;
  /** First-run onboarding completed. */
  onboarded: boolean;
  /** "We are married": turns on the private family purity helper. Off by default; per device, never synced. */
  familyPurityEnabled: boolean;
  /** Show my streak and level to friends. On by default; turning it off deletes the shared row. */
  shareProgress: boolean;
  /** Kavanah learning path the user last opened; null means the first path. */
  kavanahPathId: string | null;
};

export type SettingsState = SettingsValues & {
  setLanguage: (language: Language) => void;
  setThemePref: (themePref: ColorSchemePreference) => void;
  setTradition: (tradition: Tradition) => void;
  setLocation: (location: Location | null) => void;
  setCandleLightingMinutes: (minutes: number) => void;
  setHavdalahMinutes: (minutes: number) => void;
  setCompassMode: (compassMode: BearingMode) => void;
  setOnboarded: (onboarded: boolean) => void;
  setFamilyPurityEnabled: (enabled: boolean) => void;
  setShareProgress: (on: boolean) => void;
  setKavanahPathId: (id: string | null) => void;
};

export const SETTINGS_STORAGE_KEY = 'daily-keruv/settings';

/**
 * Merge stored settings over the defaults. Settings saved before onboarding existed have no
 * `onboarded` flag; users who had already set a location count as onboarded.
 */
export function mergePersistedSettings<T extends SettingsValues>(persisted: unknown, current: T): T {
  if (persisted == null || typeof persisted !== 'object') return current;
  const stored = persisted as Partial<SettingsValues>;
  return {
    ...current,
    ...stored,
    onboarded: stored.onboarded ?? (stored.location != null),
    familyPurityEnabled: stored.familyPurityEnabled === true,
    shareProgress: stored.shareProgress !== false,
    kavanahPathId: typeof stored.kavanahPathId === 'string' ? stored.kavanahPathId : null,
  };
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      language: deviceLanguage(),
      themePref: 'system',
      tradition: 'ashkenazi',
      location: null,
      candleLightingMinutes: 18,
      havdalahMinutes: 50,
      compassMode: 'greatCircle',
      onboarded: false,
      familyPurityEnabled: false,
      shareProgress: true,
      kavanahPathId: null,
      setLanguage: (language) => set({ language }),
      setThemePref: (themePref) => set({ themePref }),
      setTradition: (tradition) => set({ tradition }),
      setLocation: (location) => set({ location }),
      setCandleLightingMinutes: (candleLightingMinutes) => set({ candleLightingMinutes }),
      setHavdalahMinutes: (havdalahMinutes) => set({ havdalahMinutes }),
      setCompassMode: (compassMode) => set({ compassMode }),
      setOnboarded: (onboarded) => set({ onboarded }),
      setFamilyPurityEnabled: (familyPurityEnabled) => set({ familyPurityEnabled }),
      setShareProgress: (shareProgress) => set({ shareProgress }),
      setKavanahPathId: (kavanahPathId) => set({ kavanahPathId }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({
        language,
        themePref,
        tradition,
        location,
        candleLightingMinutes,
        havdalahMinutes,
        compassMode,
        onboarded,
        familyPurityEnabled,
        shareProgress,
        kavanahPathId,
      }): SettingsValues => ({
        language,
        themePref,
        tradition,
        location,
        candleLightingMinutes,
        havdalahMinutes,
        compassMode,
        onboarded,
        familyPurityEnabled,
        shareProgress,
        kavanahPathId,
      }),
      merge: mergePersistedSettings,
    },
  ),
);

export type LocationInput = {
  name: string;
  latitude: string;
  longitude: string;
  timeZone: string;
  israel: boolean;
};

export type LocationField = 'name' | 'latitude' | 'longitude' | 'timeZone';

export type ParseLocationResult =
  | { ok: true; location: Location }
  | { ok: false; error: LocationField };

function parseCoordinate(text: string, limit: number): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
}

function isValidTimeZone(tz: string): boolean {
  if (tz === '') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Validate manual location form input; returns the first invalid field on failure. */
export function parseLocationInput(input: LocationInput): ParseLocationResult {
  const name = input.name.trim();
  if (name === '') return { ok: false, error: 'name' };
  const latitude = parseCoordinate(input.latitude, 90);
  if (latitude === null) return { ok: false, error: 'latitude' };
  const longitude = parseCoordinate(input.longitude, 180);
  if (longitude === null) return { ok: false, error: 'longitude' };
  const timeZone = input.timeZone.trim();
  if (!isValidTimeZone(timeZone)) return { ok: false, error: 'timeZone' };
  return { ok: true, location: { name, latitude, longitude, timeZone, israel: input.israel } };
}
