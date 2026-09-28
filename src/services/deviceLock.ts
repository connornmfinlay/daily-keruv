// Device authentication for the private family purity section: biometrics with the phone's own
// passcode as the fallback. Nothing here leaves the device.
import * as LocalAuthentication from 'expo-local-authentication';

export type AuthResult = 'success' | 'failed' | 'noDeviceLock';

/** True when the phone has any screen lock (passcode, pattern or biometrics). */
export async function hasDeviceLock(): Promise<boolean> {
  try {
    return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

/** Asks the user to authenticate. `noDeviceLock` means there is nothing to ask, so the caller lets them in. */
export async function authenticate(promptMessage: string): Promise<AuthResult> {
  if (!(await hasDeviceLock())) return 'noDeviceLock';
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      disableDeviceFallback: false,
    });
    return result.success ? 'success' : 'failed';
  } catch {
    return 'failed';
  }
}
