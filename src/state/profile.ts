import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { appSupabase } from '../services/partnerSync';
import { cleanDisplayName, createProfileSync, type ProfileStatus, type ProfileSync } from '../services/profiles';
import { isRestNow } from './restGuard';

export const PROFILE_STORAGE_KEY = 'daily-keruv/profile';

/** This user's display name, kept on-device (and sent to their profile when sync is set up). */
export const useProfile = create<{ name: string }>()(
  persist(() => ({ name: '' }), {
    name: PROFILE_STORAGE_KEY,
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

/** undefined = not started yet; null = sync is not configured (solo mode). */
let profileSync: ProfileSync | null | undefined;

function getProfileSync(): ProfileSync | null {
  if (profileSync === undefined) {
    const client = appSupabase();
    profileSync = client ? createProfileSync({ client, isRestNow: () => isRestNow() }) : null;
  }
  return profileSync;
}

/** Save this user's name and send it (queued during a rest window, sent after havdalah). */
export function saveDisplayName(name: string): Promise<ProfileStatus> {
  const clean = cleanDisplayName(name);
  useProfile.setState({ name: clean });
  const sync = getProfileSync();
  return sync ? sync.setName(clean) : Promise.resolve('disabled');
}

/** Send a queued name, if any. Never uses the network during a rest window. */
export function syncProfileNow(): Promise<ProfileStatus> {
  const sync = getProfileSync();
  return sync ? sync.syncNow() : Promise.resolve('disabled');
}

/** Replace the running sync (tests only); a client creates one, undefined resets. */
export function setProfileClientForTests(client: SupabaseClient | null | undefined): void {
  profileSync = client === undefined ? undefined : client ? createProfileSync({ client, isRestNow: () => isRestNow() }) : null;
}
