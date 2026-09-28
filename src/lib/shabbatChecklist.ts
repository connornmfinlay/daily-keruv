/** Shabbat preparation checklist: bundled groups plus per-week progress. No React. */

import checklistJson from '@/content/shabbatChecklist.json';

import type { Bilingual } from './daily';
import { civilDay } from './time';

export type ChecklistItem = Bilingual & { id: string };

export type ChecklistGroup = {
  id: string;
  titleEn: string;
  titleHe: string;
  items: ChecklistItem[];
};

export type Progress = { done: number; total: number };

const groups = checklistJson as ChecklistGroup[];

export function getChecklist(): ChecklistGroup[] {
  return groups;
}

export function checklistItemIds(): string[] {
  return groups.flatMap((g) => g.items.map((i) => i.id));
}

/** How many of the checklist's items are ticked (ids that are no longer in the list are ignored). */
export function checklistProgress(done: Record<string, true>): Progress {
  const ids = checklistItemIds();
  return { done: ids.filter((id) => done[id]).length, total: ids.length };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Identifies the Shabbat a checklist belongs to, so ticks start fresh each week. Uses the
 * rest window id when a location is known; otherwise the civil date of the coming Saturday.
 */
export function checklistWeekKey(now: Date, windowId: string | null, timeZone?: string): string {
  if (windowId) return windowId;
  const today = civilDay(now, timeZone);
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const saturday = new Date(new Date(`${today}T12:00:00Z`).getTime() + ((6 - weekday) % 7) * DAY_MS);
  return `sat-${saturday.toISOString().slice(0, 10)}`;
}
