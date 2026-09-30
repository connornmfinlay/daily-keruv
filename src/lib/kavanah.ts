/** Kavanah curriculum: paths → units → lessons → blocks. No React. */

import amidahJson from '@/content/kavanah/amidah.json';
import everydayJson from '@/content/kavanah/everyday.json';
import focusJson from '@/content/kavanah/focus.json';
import foundationsJson from '@/content/kavanah/foundations.json';
import morningBlessingsJson from '@/content/kavanah/morning-blessings.json';

import type { SiddurSectionId } from './siddur';

/** Siddur section a lesson relates to; defined with the siddur structure. */
export type { SiddurSectionId };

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

/** Every learning path, foundations first. Add new paths (src/content/kavanah/<id>.json) here. */
export const PATHS: Path[] = [
  foundationsPath,
  morningBlessingsJson as Path,
  amidahJson as Path,
  focusJson as Path,
  everydayJson as Path,
];

export function findPath(id: string | null | undefined): Path | undefined {
  return PATHS.find((p) => p.id === id);
}

/** All lessons across every path, in path then curriculum order. */
export function allLessons(): Lesson[] {
  return PATHS.flatMap(pathLessons);
}

/** A lesson and the path it belongs to, looked up across all paths. */
export function findLesson(id: string): { path: Path; lesson: Lesson } | undefined {
  for (const path of PATHS) {
    const lesson = pathLessons(path).find((l) => l.id === id);
    if (lesson) return { path, lesson };
  }
  return undefined;
}

/**
 * The path to continue: the chosen one (else foundations); when it is finished, the first
 * unfinished path in order. Falls back to the chosen path when every path is done.
 */
export function currentPath(chosenId: string | null | undefined, completedIds: Iterable<string>): Path {
  const done = new Set(completedIds);
  const chosen = findPath(chosenId) ?? PATHS[0];
  if (nextLesson(chosen, done)) return chosen;
  return PATHS.find((p) => nextLesson(p, done)) ?? chosen;
}
