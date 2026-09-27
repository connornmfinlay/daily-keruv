import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Path } from '../lib/kavanah';
import { applyAction, initialProgress, type Badge, type Level, type ProgressState } from '../lib/progress';

/** Everything here stays on-device (reflection notes are private). */
export type ProgressValues = {
  /** Kavanah lesson ids completed, in completion order. */
  completedLessons: string[];
  /** Private reflection notes, keyed by `noteKey(lessonId, blockIndex)`. */
  notes: Record<string, string>;
  /** XP, levels and badges state from the pure engine. */
  progress: ProgressState;
};

export type LessonCompletion = {
  gained: number;
  newBadges: Badge[];
  levelUp?: Level;
  /** Id of the unit this lesson finished, if it was the unit's last open lesson. */
  unitCompleted?: string;
  /** True when the lesson had been completed before (no XP is awarded again). */
  alreadyCompleted: boolean;
};

export type ProgressStore = ProgressValues & {
  completeLesson: (path: Path, lessonId: string, dayKey: string) => LessonCompletion;
  setNote: (key: string, text: string) => void;
};

export const PROGRESS_STORAGE_KEY = 'daily-keruv/progress';

export function noteKey(lessonId: string, blockIndex: number): string {
  return `${lessonId}#${blockIndex}`;
}

const initialValues: ProgressValues = { completedLessons: [], notes: {}, progress: initialProgress };

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => ({
      ...initialValues,
      completeLesson: (path, lessonId, dayKey) => {
        const { completedLessons, progress } = get();
        const unit = path.units.find((u) => u.lessons.some((l) => l.id === lessonId));
        if (!unit || completedLessons.includes(lessonId)) {
          return { gained: 0, newBadges: [], alreadyCompleted: !!unit };
        }
        // Awarded once ever: the completed list guards repeats on later days too.
        const done = [...completedLessons, lessonId];
        const lesson = applyAction(progress, { type: 'kavanahLesson', lessonId }, dayKey);
        const result: LessonCompletion = {
          gained: lesson.gained,
          newBadges: lesson.newBadges,
          levelUp: lesson.levelUp,
          alreadyCompleted: false,
        };
        let state = lesson.state;
        if (unit.lessons.every((l) => done.includes(l.id))) {
          const u = applyAction(state, { type: 'kavanahUnitCompleted', unitId: unit.id }, dayKey);
          state = u.state;
          result.gained += u.gained;
          result.newBadges = [...result.newBadges, ...u.newBadges];
          result.levelUp = u.levelUp ?? result.levelUp;
          result.unitCompleted = unit.id;
        }
        set({ completedLessons: done, progress: state });
        return result;
      },
      setNote: (key, text) => set({ notes: { ...get().notes, [key]: text } }),
    }),
    {
      name: PROGRESS_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): ProgressValues => ({
        completedLessons: s.completedLessons,
        notes: s.notes,
        progress: s.progress,
      }),
    },
  ),
);
