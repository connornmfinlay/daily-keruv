/** Kavanah curriculum: paths → units → lessons → blocks. No React. */

import foundationsJson from '@/content/kavanah/foundations.json';

/**
 * Siddur section a lesson relates to. Kept minimal here; the siddur tasks
 * may widen this union as sections are added.
 */
export type SiddurSectionId = 'shema' | 'amidah' | 'brachot' | 'birkatHamazon';

export type Block =
  | { type: 'text'; en: string; he: string }
  /** `ref` is a Sefaria-style reference, e.g. "Berakhot 13a". */
  | { type: 'source'; ref: string; en: string; he: string }
  | { type: 'reflect'; promptEn: string; promptHe: string }
  /** A try-this-today exercise. */
  | { type: 'practice'; en: string; he: string }
  | {
      type: 'quiz';
      questionEn: string;
      questionHe: string;
      options: { en: string; he: string }[];
      answer: number;
      explainEn: string;
      explainHe: string;
    };

export type Lesson = {
  id: string;
  titleEn: string;
  titleHe: string;
  minutes: number;
  blocks: Block[];
  relatedPrayer?: SiddurSectionId;
  xp: number;
};

export type Unit = { id: string; titleEn: string; titleHe: string; lessons: Lesson[] };

export type Path = {
  id: string;
  titleEn: string;
  titleHe: string;
  descriptionEn: string;
  descriptionHe: string;
  units: Unit[];
};

export type PathProgress = { completed: number; total: number; fraction: number };

export const foundationsPath = foundationsJson as Path;

/** All lessons of a path in curriculum order. */
export function pathLessons(path: Path): Lesson[] {
  return path.units.flatMap((u) => u.lessons);
}

/** First lesson (in order) not yet completed, or null when the path is done. */
export function nextLesson(path: Path, completedIds: Iterable<string>): Lesson | null {
  const done = new Set(completedIds);
  return pathLessons(path).find((l) => !done.has(l.id)) ?? null;
}

/** Completed/total counts for a path; ids from other paths are ignored. */
export function pathProgress(path: Path, completedIds: Iterable<string>): PathProgress {
  const done = new Set(completedIds);
  const lessons = pathLessons(path);
  const completed = lessons.filter((l) => done.has(l.id)).length;
  const total = lessons.length;
  return { completed, total, fraction: total === 0 ? 0 : completed / total };
}
