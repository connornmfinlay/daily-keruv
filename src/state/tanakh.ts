import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { addReadChapter, chapterXpId, type ChapterPos, type ReadChapters } from '../lib/tanakh';
import { useProgress } from './progress';
import { useStreak } from './streak';

/** Tanakh study progress stays on-device. */
export type TanakhValues = {
  /** Chapters marked as read, per book title. */
  read: ReadChapters;
  /** Chapter last opened, for "Continue" on the Learn tab. */
  last: ChapterPos | null;
};

export type ChapterCompletion = { gained: number; alreadyRead: boolean };

export type TanakhStore = TanakhValues & {
  openChapter: (pos: ChapterPos) => void;
  /**
   * Mark a chapter read: awards `learningChunk` XP the first time only (re-marking gives none)
   * and counts today for the joint streak, like other reading.
   */
  markRead: (pos: ChapterPos, dayKey: string) => ChapterCompletion;
};

export const TANAKH_STORAGE_KEY = 'daily-keruv/tanakh';

const initialValues: TanakhValues = { read: {}, last: null };

export const useTanakh = create<TanakhStore>()(
  persist(
    (set, get) => ({
      ...initialValues,
      openChapter: (pos) => {
        const { last } = get();
        if (last?.book !== pos.book || last.chapter !== pos.chapter) set({ last: pos });
      },
      markRead: (pos, dayKey) => {
        const { read } = get();
        const updated = addReadChapter(read, pos);
        const alreadyRead = updated === read;
        const gained = alreadyRead
          ? 0
          : useProgress.getState().recordAction({ type: 'learningChunk', chunkId: chapterXpId(pos) }, dayKey).gained;
        if (!alreadyRead) set({ read: updated });

        const streak = useStreak.getState();
        if (streak.lastCountedDay === null || streak.lastCountedDay < dayKey) {
          streak.dispatch({ type: 'dayCompleted', day: dayKey, by: 'me' });
        }
        return { gained, alreadyRead };
      },
    }),
    {
      name: TANAKH_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): TanakhValues => ({ read: s.read, last: s.last }),
    },
  ),
);
