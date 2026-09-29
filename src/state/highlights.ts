import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { normalizeQuote, type Highlight } from '../lib/highlights';
import { canShareHighlight, newUuid } from '../lib/sharedNotes';

export type HighlightsValues = { highlights: Highlight[] };
export type HighlightsStore = HighlightsValues & {
  add: (highlight: Pick<Highlight, 'anchor' | 'color' | 'note' | 'bookId'>) => string;
  update: (id: string, changes: Partial<Pick<Highlight, 'note' | 'color'>>) => void;
  remove: (id: string) => void;
  toggleShared: (id: string) => void;
  /** Share with the partner or keep private; a first share gets a stable shared id. */
  setShared: (id: string, shared: boolean) => void;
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
      setShared: (id, shared) => set((s) => ({ highlights: s.highlights.map((h) => h.id === id && h.shared !== shared
        && (!shared || canShareHighlight(h))
        ? { ...h, shared, sharedId: h.sharedId ?? newUuid(), updatedAt: Date.now() } : h) })),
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
