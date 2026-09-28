import { createTextStore, type TextStore } from '../services/textStore';
import { isRestNow } from './restGuard';

let store: TextStore | null = null;

/** The app's single text store (created on first use), guarded by the shared rest-window check. */
export function getTextStore(): TextStore {
  return (store ??= createTextStore({ isRestNow: () => isRestNow() }));
}
