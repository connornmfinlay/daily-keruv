// On-device storage for the family purity helper. SecureStore, not AsyncStorage: device backups
// copy AsyncStorage off the phone, while these keys are kept device-only (this-device-only
// keychain class on iOS; Keystore-backed values on Android).
// One small key per entry keeps every value well under SecureStore's size guidance.
// Errors carry no dates or content.
import * as SecureStore from 'expo-secure-store';

export const KEY_PREFIX = 'fp.';
export const KEYS = {
  index: 'fp.index',
  customs: 'fp.customs',
  state: 'fp.state',
  entry: (id: string) => `fp.entry.${id}`,
} as const;

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await SecureStore.getItemAsync(key, OPTIONS);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, JSON.stringify(value), OPTIONS);
  } catch {
    console.warn('Could not save private data');
  }
}

export async function removeKey(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key, OPTIONS);
  } catch {
    console.warn('Could not remove private data');
  }
}
