import type { SupabaseClient } from '@supabase/supabase-js';
import { create } from 'zustand';

import { sharedChanges, type SharedNote } from '../lib/sharedNotes';
import { appSupabase } from '../services/partnerSync';
import { createSharedNotesSync, type SharedNotesStatus, type SharedNotesSync } from '../services/sharedNotes';
import { useFriends } from './friends';
import { useHighlights } from './highlights';
import { isRestNow } from './restGuard';

/** The partner's shared notes on this device (loaded from the sync's own storage). */
export const usePartnerNotes = create<{ notes: SharedNote[] }>()(() => ({ notes: [] }));

/** undefined = not started yet; null = sharing is not configured (solo mode). */
let sharedSync: SharedNotesSync | null | undefined;
let unsubscribe: (() => void) | null = null;

/** Watch the highlights store: shared ones that change are pushed, unshared ones soft-deleted. */
function watchHighlights(sync: SharedNotesSync): void {
  let prev = useHighlights.getState().highlights;
  unsubscribe = useHighlights.subscribe((s) => {
    const { push, unshare } = sharedChanges(prev, s.highlights);
    prev = s.highlights;
    for (const h of push) void sync.push(h);
    for (const h of unshare) void sync.unshare(h);
  });
}

/**
 * Connect note sharing once, at app start. `client` is for tests: by default the Supabase
 * client comes from the env config (none: solo mode, nothing is shared).
 */
export function startSharedNotes(client?: SupabaseClient | null): SharedNotesSync | null {
  if (sharedSync !== undefined) return sharedSync;
  const c = client === undefined ? appSupabase() : client;
  if (!c) return (sharedSync = null);
  const sync = createSharedNotesSync({
    client: c,
    isRestNow: () => isRestNow(),
    onNotes: (notes) => usePartnerNotes.setState({ notes }),
    friendIds: () => useFriends.getState().friends.map((f) => f.id),
    onStaleRecipients: (noteId, ids) => {
      const h = useHighlights.getState().highlights.find((x) => x.sharedId === noteId);
      if (!h?.audience) return;
      useHighlights.getState().setAudience(h.id, {
        ...h.audience,
        friendIds: h.audience.friendIds.filter((id) => !ids.includes(id)),
      });
    },
    // Unlinking keeps the flags, so pairing again re-shares these.
    sharedHighlights: () => useHighlights.getState().highlights.filter((h) => h.shared),
  });
  sharedSync = sync;
  void sync.cached().then((notes) => usePartnerNotes.setState({ notes }), () => {});
  // Start after the highlights are loaded, so loading them is not mistaken for new shares.
  if (useHighlights.persist.hasHydrated()) watchHighlights(sync);
  else {
    const off = useHighlights.persist.onFinishHydration(() => {
      off();
      watchHighlights(sync);
    });
  }
  return sync;
}

/** Send queued changes and pull the partner's notes. Never uses the network during a rest window. */
export function syncSharedNotesNow(): Promise<SharedNotesStatus> {
  const sync = sharedSync === undefined ? startSharedNotes() : sharedSync;
  return sync ? sync.syncNow() : Promise.resolve('disabled');
}

/** Reset (tests only). */
export function resetSharedNotesForTests(): void {
  unsubscribe?.();
  unsubscribe = null;
  sharedSync = undefined;
  usePartnerNotes.setState({ notes: [] });
}
