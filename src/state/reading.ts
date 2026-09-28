import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { chunkId, nextChunk, type Position } from '../lib/reading';
import { useProgress } from './progress';
import { useStreak } from './streak';

/** Reading progress stays on-device. */
export type ReadingValues = {
  /** Sequential position per book id (absent: the start). */
  positions: Record<string, Position>;
  /** Chunk count of the unit at each book's position, once fetched (for progress rings). */
  chunkCounts: Record<string, number>;
  /** Chunk ids completed (XP is awarded once per chunk, ever). */
  completedChunks: Record<string, true>;
  /** Talmud follows the worldwide Daf Yomi schedule instead of reading in order. */
  dafYomi: boolean;
  /** Book last opened, for the "Today's reading" card. */
  lastBookId: string | null;
};

export type ChunkCompletion = {
  gained: number;
  alreadyCompleted: boolean;
  /** The book's next position (sequential reading only), null when the book is finished. */
  next: Position | null;
};

export type ReadingStore = ReadingValues & {
  openBook: (bookId: string) => void;
  setDafYomi: (on: boolean) => void;
  setChunkCount: (bookId: string, count: number) => void;
  /**
   * Mark `pos` read: awards `learningChunk` XP the first time, counts today for the joint
   * streak, and advances the book's position when `pos` is where the reader was.
   */
  completeChunk: (
    bookId: string,
    pos: Position,
    counts: { chunkCount: number; unitCount: number },
    dayKey: string,
  ) => ChunkCompletion;
};

export const READING_STORAGE_KEY = 'daily-keruv/reading';

export const START: Position = { unitIndex: 0, chunkIndex: 0 };

const initialValues: ReadingValues = {
  positions: {},
  chunkCounts: {},
  completedChunks: {},
  dafYomi: false,
  lastBookId: null,
};

export const useReading = create<ReadingStore>()(
  persist(
    (set, get) => ({
      ...initialValues,
      openBook: (bookId) => set({ lastBookId: bookId }),
      setDafYomi: (dafYomi) => set({ dafYomi }),
      setChunkCount: (bookId, count) => {
        if (get().chunkCounts[bookId] !== count) set({ chunkCounts: { ...get().chunkCounts, [bookId]: count } });
      },
      completeChunk: (bookId, pos, { chunkCount, unitCount }, dayKey) => {
        const id = chunkId(bookId, pos);
        const { completedChunks, positions } = get();
        const alreadyCompleted = !!completedChunks[id];
        const gained = alreadyCompleted
          ? 0
          : useProgress.getState().recordAction({ type: 'learningChunk', chunkId: id }, dayKey).gained;

        const current = positions[bookId] ?? START;
        const atPosition = current.unitIndex === pos.unitIndex && current.chunkIndex === pos.chunkIndex;
        const next = nextChunk(pos, chunkCount, unitCount);
        const updates: Partial<ReadingValues> = {};
        if (!alreadyCompleted) updates.completedChunks = { ...completedChunks, [id]: true };
        if (atPosition) {
          // A finished book sits one past its last unit.
          updates.positions = { ...positions, [bookId]: next ?? { unitIndex: unitCount, chunkIndex: 0 } };
          if (next && next.unitIndex !== pos.unitIndex) {
            const { [bookId]: _dropped, ...rest } = get().chunkCounts;
            updates.chunkCounts = rest;
          }
        }
        set(updates);

        const streak = useStreak.getState();
        if (streak.lastCountedDay === null || streak.lastCountedDay < dayKey) {
          streak.dispatch({ type: 'dayCompleted', day: dayKey, by: 'me' });
        }
        return { gained, alreadyCompleted, next };
      },
    }),
    {
      name: READING_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): ReadingValues => ({
        positions: s.positions,
        chunkCounts: s.chunkCounts,
        completedChunks: s.completedChunks,
        dafYomi: s.dafYomi,
        lastBookId: s.lastBookId,
      }),
    },
  ),
);
