import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { TANAKH_BOOK_ID } from '../content/books';
import { firstOpenChunk } from '../lib/reading';
import {
  addReadChapter,
  chapterAtTrackIndex,
  chapterXpId,
  type ChapterPos,
  type ReadChapters,
} from '../lib/tanakh';
import { useProgress } from './progress';
import { useReading } from './reading';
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
  /** Adds a chapter to the read list only (no XP or streak): used by the daily track bridge. */
  addRead: (pos: ChapterPos) => void;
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
      addRead: (pos) => {
        const { read } = get();
        const updated = addReadChapter(read, pos);
        if (updated !== read) set({ read: updated });
      },
    }),
    {
      name: TANAKH_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): TanakhValues => ({ read: s.read, last: s.last }),
    },
  ),
);

/**
 * Bridge from the daily Tanakh track (a Learn book) to chapter study, one way: once every chunk
 * of a track unit is complete, that chapter is marked read here too. No extra XP or streak, as
 * the track already awarded them per chunk. Returns the chapter marked, or null.
 */
export function syncTrackChapter(bookId: string, unitIndex: number, chunkCount: number): ChapterPos | null {
  if (bookId !== TANAKH_BOOK_ID) return null;
  const pos = chapterAtTrackIndex(unitIndex);
  if (!pos) return null;
  const { completedChunks } = useReading.getState();
  if (firstOpenChunk(bookId, unitIndex, chunkCount, completedChunks) !== null) return null;
  useTanakh.getState().addRead(pos);
  return pos;
}
