import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { normalizeQuote, type Audience, type Highlight } from '../lib/highlights';
import {
  audienceOf, canShareHighlight, isAudienceEmpty, newUuid, normalizeAudience, PARTNER_ONLY, sameAudience,
} from '../lib/sharedNotes';

export type HighlightsValues = { highlights: Highlight[] };
export type HighlightsStore = HighlightsValues & {
  add: (highlight: Pick<Highlight, 'anchor' | 'color' | 'note' | 'bookId'>) => string;
  update: (id: string, changes: Partial<Pick<Highlight, 'note' | 'color'>>) => void;
  remove: (id: string) => void;
  toggleShared: (id: string) => void;
  /** Share with the partner or keep private; a first share gets a stable shared id. */
  setShared: (id: string, shared: boolean) => void;
  /** Choose who a note is shared with (nobody: private). A first share gets a stable shared id. */
  setAudience: (id: string, audience: Audience) => void;
};

export const HIGHLIGHTS_STORAGE_KEY = 'daily-keruv/highlights';
let counter = 0;

/** Private on-device storage. Sharing only records intent; the sync lives in state/sharedNotes. */
export const useHighlights = create<HighlightsStore>()(
  persist(
    (set, get) => ({
      highlights: [],
      add: (highlight) => {
        const now = Date.now();
        const id = `${now.toString(36)}-${(counter++).toString(36)}`;
        set((s) => ({ highlights: [...s.highlights, {
          ...highlight,
          anchor: { ...highlight.anchor, quote: normalizeQuote(highlight.anchor.quote) },
          id, createdAt: now, updatedAt: now, shared: false,
        }] }));
        return id;
      },
      update: (id, changes) => set((s) => ({ highlights: s.highlights.map((h) => h.id === id
        ? { ...h, ...changes, updatedAt: Date.now() } : h) })),
      remove: (id) => set((s) => ({ highlights: s.highlights.filter((h) => h.id !== id) })),
      toggleShared: (id) => {
        const h = get().highlights.find((x) => x.id === id);
        if (h) get().setShared(id, !h.shared);
      },
      setShared: (id, shared) => {
        const h = get().highlights.find((x) => x.id === id);
        if (!h || h.shared === shared) return;
        get().setAudience(id, shared ? PARTNER_ONLY : { partner: false, allFriends: false, friendIds: [] });
      },
      setAudience: (id, audience) => set((s) => ({ highlights: s.highlights.map((h) => {
        if (h.id !== id) return h;
        const next = normalizeAudience(audience);
        const on = !isAudienceEmpty(next);
        if (on && !canShareHighlight(h)) return h;
        if (h.shared === on && (!on || sameAudience(audienceOf(h), next))) return h;
        return { ...h, shared: on, audience: on ? next : undefined, sharedId: on ? (h.sharedId ?? newUuid()) : h.sharedId,
          updatedAt: Date.now() };
      }) })),
    }),
    {
      name: HIGHLIGHTS_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ highlights }): HighlightsValues => ({ highlights }),
    },
  ),
);

const newestFirst = (highlights: Highlight[]) => highlights.reverse().sort((a, b) => b.createdAt - a.createdAt);
export const selectHighlightsByRef = (state: HighlightsValues, ref: string): Highlight[] =>
  newestFirst(state.highlights.filter((h) => h.anchor.ref === ref));
export const selectHighlightsByBook = (state: HighlightsValues, bookId: string): Highlight[] =>
  newestFirst(state.highlights.filter((h) => h.bookId === bookId));
