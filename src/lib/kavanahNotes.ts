/** Short inline kavanah notes for siddur sections, and the lessons linked from them. No React. */
import notesJson from '@/content/siddur/kavanahNotes.json';

import { pathLessons, type Lesson, type Path } from './kavanah';
import type { SiddurSectionId } from './siddur';

export type Bilingual = { en: string; he: string };

/** A note paraphrases its `source` where one is given; it never quotes. */
export type KavanahNote = Bilingual & { source?: Bilingual };

export const KAVANAH_NOTES = notesJson as Partial<Record<SiddurSectionId, KavanahNote>>;

export function kavanahNoteFor(id: SiddurSectionId): KavanahNote | null {
  return KAVANAH_NOTES[id] ?? null;
}

/** Lessons of `path` whose `relatedPrayer` is this section, in curriculum order. */
export function lessonsForSection(path: Path, id: SiddurSectionId): Lesson[] {
  return pathLessons(path).filter((l) => l.relatedPrayer === id);
}

/** Where the Amidah starts: the section that offers the Jerusalem compass. */
export function isAmidahStart(id: SiddurSectionId): boolean {
  return id === 'amidah';
}
