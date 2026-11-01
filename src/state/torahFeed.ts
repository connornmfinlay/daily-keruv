import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { FEED_START, type FeedMode, type VersePos } from '../lib/torahFeed';

/** Torah feed progress stays on-device. */
export type TorahFeedValues = {
  mode: FeedMode;
  /** Where "continue" mode resumes: the last verse card shown. */
  position: VersePos;
  /** The last verse shown in parsha mode, for the week it belongs to (key = the week's Shabbat). */
  parsha: { week: string; position: VersePos } | null;
};

export type TorahFeedStore = TorahFeedValues & {
  setMode: (mode: FeedMode) => void;
  /** Records the verse on screen for the current mode. */
  see: (mode: FeedMode, pos: VersePos, week?: string) => void;
};

export const TORAH_FEED_STORAGE_KEY = 'daily-keruv/torah-feed';

const initialValues: TorahFeedValues = { mode: 'continue', position: FEED_START, parsha: null };

const same = (a: VersePos, b: VersePos) => a.book === b.book && a.chapter === b.chapter && a.verse === b.verse;

export const useTorahFeed = create<TorahFeedStore>()(
  persist(
    (set, get) => ({
      ...initialValues,
      setMode: (mode) => {
        if (get().mode !== mode) set({ mode });
      },
      see: (mode, pos, week) => {
        if (mode === 'continue') {
          if (!same(get().position, pos)) set({ position: pos });
          return;
        }
        if (!week) return;
        const current = get().parsha;
        if (current?.week !== week || !same(current.position, pos)) set({ parsha: { week, position: pos } });
      },
    }),
    {
      name: TORAH_FEED_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ mode, position, parsha }) => ({ mode, position, parsha }),
    },
  ),
);
