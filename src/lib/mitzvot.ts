/** Browse and filter helpers for the mitzvot list. No React. */

import mitzvotJson from '@/content/mitzvot.json';

import type { Mitzvah, MitzvahCategory } from './daily';

export const MITZVAH_CATEGORIES: MitzvahCategory[] = [
  'daily',
  'prayer',
  'shabbat',
  'kashrut',
  'holidays',
  'between-people',
];

export function allMitzvot(): Mitzvah[] {
  return mitzvotJson as Mitzvah[];
}

/** Filters by category (null = all) and a text query matched against titles and summaries in both languages. */
export function filterMitzvot(
  items: Mitzvah[],
  category: MitzvahCategory | null,
  query: string,
): Mitzvah[] {
  const q = query.trim().toLowerCase();
  return items.filter((m) => {
    if (category && m.category !== category) return false;
    if (!q) return true;
    return [m.titleEn, m.titleHe, m.summaryEn, m.summaryHe].some((s) => s.toLowerCase().includes(q));
  });
}

/** Groups items by category in display order, dropping empty groups. */
export function groupMitzvot(items: Mitzvah[]): { category: MitzvahCategory; items: Mitzvah[] }[] {
  return MITZVAH_CATEGORIES.map((category) => ({
    category,
    items: items.filter((m) => m.category === category),
  })).filter((g) => g.items.length > 0);
}
