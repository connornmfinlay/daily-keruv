import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Nusach } from '../lib/siddur';
import { RestWindowError } from '../services/sefaria';
import {
  siddurStatus,
  switchNusach,
  type SiddurStatus,
  type SiddurStore,
} from '../services/siddurDownload';
import { useSettings, type Tradition } from './settings';
import { getTextStore } from './textStore';

export type SiddurDownloadStatus = SiddurStatus | 'downloading';

export type SiddurDownloadState = {
  /** The nusach that `status` and `progress` describe. */
  nusach: Nusach | null;
  status: SiddurDownloadStatus;
  progress: { done: number; total: number };
  /** 'rest' when blocked by a rest window, else the error message; null after a clean run. */
  lastError: string | null;
  /** How many sections failed in the last run (0 after a clean run). */
  failedCount: number;
};

export const SIDDUR_STORAGE_KEY = 'daily-keruv/siddur';

const INITIAL: SiddurDownloadState = {
  nusach: null,
  status: 'none',
  progress: { done: 0, total: 0 },
  lastError: null,
  failedCount: 0,
};

export const useSiddur = create<SiddurDownloadState>()(
  persist(() => INITIAL, {
    name: SIDDUR_STORAGE_KEY,
    storage: createJSONStorage(() => AsyncStorage),
    // A download in progress does not survive a restart: it resumes as partial.
    partialize: (s): SiddurDownloadState => ({
      ...s,
      status: s.status === 'downloading' ? 'partial' : s.status,
    }),
  }),
);

export const nusachFor = (tradition: Tradition): Nusach =>
  tradition === 'sephardi' ? 'edot' : 'ashkenaz';

const otherNusach = (n: Nusach): Nusach => (n === 'ashkenaz' ? 'edot' : 'ashkenaz');

let running: { nusach: Nusach; promise: Promise<void> } | null = null;

async function run(nusach: Nusach, store: SiddurStore): Promise<void> {
  const set = (s: Partial<SiddurDownloadState>) => useSiddur.setState(s);
  const statusNow = () =>
    siddurStatus(nusach, store).then(
      (r) => r.status,
      (): SiddurStatus => 'partial',
    );
  set({ nusach, status: 'downloading', lastError: null, failedCount: 0 });
  try {
    // The other nusach stays pinned until this one is complete.
    const { failed } = await switchNusach(otherNusach(nusach), nusach, store, {
      onProgress: (done, total) => set({ progress: { done, total } }),
    });
    set({
      status: await statusNow(),
      lastError: failed.length ? `${failed.length} sections failed to download` : null,
      failedCount: failed.length,
    });
  } catch (e) {
    set({
      status: await statusNow(),
      lastError: e instanceof RestWindowError ? 'rest' : String(e),
    });
  }
}

/**
 * Makes sure the siddur for `nusach` is downloaded and pinned (resuming if partial), and that
 * the other nusach is released once it is. Concurrent calls for the same nusach share one run.
 */
export function ensureSiddur(nusach: Nusach, store: SiddurStore = getTextStore()): Promise<void> {
  if (running?.nusach === nusach) return running.promise;
  const previous = running?.promise ?? Promise.resolve();
  const promise = previous.then(() => run(nusach, store));
  const entry = { nusach, promise };
  running = entry;
  void promise.finally(() => {
    if (running === entry) running = null;
  });
  return promise;
}

function useSettingsHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useSettings.persist.hasHydrated());
  useEffect(() => {
    const check = () => setHydrated(useSettings.persist.hasHydrated());
    const unsub = useSettings.persist.onFinishHydration(check);
    check();
    return unsub;
  }, []);
  return hydrated;
}

/**
 * For the siddur screen: starts (or resumes) the download of the user's nusach when the siddur
 * is opened, and again when the tradition setting changes. Not meant for app launch.
 */
export function useSiddurDownload(): SiddurDownloadState & { retry: () => Promise<void> } {
  const hydrated = useSettingsHydrated();
  const nusach = nusachFor(useSettings((s) => s.tradition));
  const state = useSiddur();

  useEffect(() => {
    // Wait for the saved tradition, or the default could start the wrong nusach.
    if (hydrated) void ensureSiddur(nusach);
  }, [hydrated, nusach]);

  const retry = useCallback(() => ensureSiddur(nusach), [nusach]);
  return { ...state, retry };
}
