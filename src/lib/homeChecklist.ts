/** Jewish home setup checklist: bundled groups, filtered by tradition, plus progress. No React. */

import homeChecklistJson from '@/content/homeChecklist.json';

import type { Bilingual, Tradition } from './daily';
import type { Progress } from './shabbatChecklist';

export type HomeChecklistItem = Bilingual & {
  id: string;
  whyEn: string;
  whyHe: string;
  /** When set, the item is shown only for this tradition. */
  tradition?: Tradition;
};

/** A guide topic or holiday to read more about. */
export type HomeChecklistLink = Bilingual & { section: 'family' | 'kashrut' | 'shabbat' | 'holidays'; id: string };

export type HomeChecklistGroup = {
  id: string;
  titleEn: string;
  titleHe: string;
  links?: HomeChecklistLink[];
  items: HomeChecklistItem[];
};

const groups = homeChecklistJson as HomeChecklistGroup[];

/** Every group, with items for the other tradition removed. */
export function getHomeChecklist(tradition: Tradition): HomeChecklistGroup[] {
  return groups
    .map((g) => ({ ...g, items: g.items.filter((i) => i.tradition === undefined || i.tradition === tradition) }))
    .filter((g) => g.items.length > 0);
}

export function homeChecklistItemIds(tradition: Tradition): string[] {
  return getHomeChecklist(tradition).flatMap((g) => g.items.map((i) => i.id));
}

/** How many of the visible items are ticked (unknown ids and other traditions' items are ignored). */
export function homeChecklistProgress(done: Record<string, true>, tradition: Tradition): Progress {
  const ids = homeChecklistItemIds(tradition);
  return { done: ids.filter((id) => done[id]).length, total: ids.length };
}
