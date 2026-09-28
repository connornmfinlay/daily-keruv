import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Path } from '../lib/kavanah';
import {
  applyAction,
  initialProgress,
  type ApplyResult,
  type Badge,
  type Level,
  type ProgressAction,
  type ProgressState,
} from '../lib/progress';
import { civilDay } from '../lib/time';

/** Everything here stays on-device (reflection notes are private). */
export type ProgressValues = {
  /** Kavanah lesson ids completed, in completion order. */
  completedLessons: string[];
  /** Private reflection notes, keyed by `noteKey(lessonId, blockIndex)`. */
  notes: Record<string, string>;
  /** XP, levels and badges state from the pure engine. */
  progress: ProgressState;
  /** Day ('YYYY-MM-DD') each badge was earned, by badge id. */
  badgeDates: Record<string, string>;
};

/** A level-up or new badge waiting to be celebrated (shown once, then dismissed). */
export type Celebration = { kind: 'level'; level: Level } | { kind: 'badge'; badge: Badge };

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
  /** Queue of pending celebrations; in memory only. */
  celebrations: Celebration[];
  completeLesson: (path: Path, lessonId: string, dayKey: string) => LessonCompletion;
  /** Award XP for an action (once per action per day) and queue any level-up or new badges. */
  recordAction: (action: ProgressAction, dayKey: string) => ApplyResult;
  /** Remove the celebration currently shown. */
  dismissCelebration: () => void;
  setNote: (key: string, text: string) => void;
};

export const PROGRESS_STORAGE_KEY = 'daily-keruv/progress';

export function noteKey(lessonId: string, blockIndex: number): string {
  return `${lessonId}#${blockIndex}`;
}

const initialValues: ProgressValues = {
  completedLessons: [],
  notes: {},
  progress: initialProgress,
  badgeDates: {},
};

function withDates(dates: Record<string, string>, badges: Badge[], day: string): Record<string, string> {
  if (badges.length === 0) return dates;
  const next = { ...dates };
  for (const b of badges) next[b.id] ??= day;
  return next;
}

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => ({
      ...initialValues,
      celebrations: [],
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
        // The lesson screen celebrates these itself, so they are not queued here.
        set({
          completedLessons: done,
          progress: state,
          badgeDates: withDates(get().badgeDates, result.newBadges, dayKey),
        });
        return result;
      },
      recordAction: (action, dayKey) => {
        const { progress, badgeDates, celebrations } = get();
        const result = applyAction(progress, action, dayKey);
        if (result.state === progress) return result;
        const queued: Celebration[] = [
          ...(result.levelUp ? [{ kind: 'level' as const, level: result.levelUp }] : []),
          ...result.newBadges.map((badge) => ({ kind: 'badge' as const, badge })),
        ];
        set({
          progress: result.state,
          // dayKey may be a rest window id (shabbatKept), so date badges by today instead.
          badgeDates: withDates(badgeDates, result.newBadges, civilDay(new Date())),
          celebrations: queued.length ? [...celebrations, ...queued] : celebrations,
        });
        return result;
      },
      dismissCelebration: () => set({ celebrations: get().celebrations.slice(1) }),
      setNote: (key, text) => set({ notes: { ...get().notes, [key]: text } }),
    }),
    {
      name: PROGRESS_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): ProgressValues => ({
        completedLessons: s.completedLessons,
        notes: s.notes,
        progress: s.progress,
        badgeDates: s.badgeDates,
      }),
    },
  ),
);
