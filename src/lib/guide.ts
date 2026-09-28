/** Shabbat, Kashrut and Family guides: bundled topics with tradition-aware items. No React. */

import familyGuideJson from '@/content/familyGuide.json';
import kashrutGuideJson from '@/content/kashrutGuide.json';
import kashrutQuestionsJson from '@/content/kashrutQuestions.json';
import shabbatGuideJson from '@/content/shabbatGuide.json';

import type { Bilingual, Tradition } from './daily';

export type GuideSection = 'shabbat' | 'kashrut' | 'family';

export type GuideItem = Bilingual & { source?: string; tradition?: Tradition };

export type GuideTopic = {
  id: string;
  titleEn: string;
  titleHe: string;
  items: GuideItem[];
};

const guides: Record<GuideSection, GuideTopic[]> = {
  shabbat: shabbatGuideJson as GuideTopic[],
  kashrut: kashrutGuideJson as GuideTopic[],
  family: familyGuideJson as GuideTopic[],
};

export function isGuideSection(value: unknown): value is GuideSection {
  return value === 'shabbat' || value === 'kashrut' || value === 'family';
}

function forTradition(topic: GuideTopic, tradition: Tradition): GuideTopic {
  const items = topic.items.filter((i) => i.tradition === undefined || i.tradition === tradition);
  return { ...topic, items };
}

/** All topics in a section, with items for other traditions removed. */
export function getGuide(section: GuideSection, tradition: Tradition): GuideTopic[] {
  return guides[section].map((topic) => forTradition(topic, tradition));
}

/** One topic by id, with items for other traditions removed; null if unknown. */
export function getGuideTopic(
  section: GuideSection,
  id: string,
  tradition: Tradition,
): GuideTopic | null {
  const topic = guides[section].find((t) => t.id === id);
  return topic ? forTradition(topic, tradition) : null;
}

export type GuideQuestion = {
  id: string;
  qEn: string;
  qHe: string;
  aEn: string;
  aHe: string;
  source?: string;
  tradition?: Tradition;
  /** Id of the Kashrut topic with more detail. */
  topic?: string;
};

const kashrutQuestions = kashrutQuestionsJson as GuideQuestion[];

/** The Kashrut questions and answers, without those written for the other tradition. */
export function getKashrutQuestions(tradition: Tradition): GuideQuestion[] {
  return kashrutQuestions.filter((q) => q.tradition === undefined || q.tradition === tradition);
}
