/** Deterministic "of the day" selection over bundled content. No React. */

import familyFactsJson from '@/content/familyFacts.json';
import kashrutFactsJson from '@/content/kashrutFacts.json';
import mitzvotJson from '@/content/mitzvot.json';
import shabbatFactsJson from '@/content/shabbatFacts.json';

export type Tradition = 'ashkenazi' | 'sephardi';

export type Bilingual = { en: string; he: string };

export type MitzvahCategory =
  | 'daily'
  | 'shabbat'
  | 'kashrut'
  | 'between-people'
  | 'prayer'
  | 'holidays';

export type Mitzvah = {
  id: string;
  titleEn: string;
  titleHe: string;
  summaryEn: string;
  summaryHe: string;
  source: string;
  category: MitzvahCategory;
  traditionNote?: Partial<Record<Tradition, Bilingual>>;
};

export type Fact = Bilingual & { id: string; source?: string; tradition?: Tradition };

const mitzvot = mitzvotJson as Mitzvah[];
const shabbatFacts = shabbatFactsJson as Fact[];
const kashrutFacts = kashrutFactsJson as Fact[];
const familyFacts = familyFactsJson as Fact[];

/** Keeps items with no tradition tag, or tagged with the given tradition. */
export function filterByTradition<T extends { id: string; tradition?: Tradition }>(
  items: T[],
  tradition: Tradition,
): T[] {
  return items.filter((item) => item.tradition === undefined || item.tradition === tradition);
}

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Whole days since 1970-01-01 for a 'YYYY-MM-DD' calendar date. */
function dayNumber(day: string): number {
  const m = DAY_RE.exec(day);
  if (!m) throw new Error(`Invalid day "${day}", expected YYYY-MM-DD`);
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / MS_PER_DAY);
}

/** FNV-1a 32-bit string hash. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 PRNG: returns floats in [0, 1). */
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Picks one item for a calendar day. The salt seeds a shuffled order of the
 * items, which is then walked one item per day, so consecutive days differ
 * (when there is more than one item) and every item appears once per cycle.
 */
export function pickOfTheDay<T extends { id: string }>(items: T[], day: string, salt: string): T {
  return pickAtIndex(items, dayNumber(day), salt);
}

/** The salted shuffled order walked one item per step; `index` may be any integer. */
function pickAtIndex<T extends { id: string }>(items: T[], index: number, salt: string): T {
  if (items.length === 0) throw new Error('pickOfTheDay: no items');
  const order = items.map((_, i) => i);
  const rand = rng(hash(salt));
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const n = order.length;
  const pos = ((index % n) + n) % n;
  return items[order[pos]];
}

/** Mitzvah of the day. Its `traditionNote[tradition]`, if any, holds the matching custom. */
export function getMitzvahOfDay(day: string, tradition: Tradition): Mitzvah {
  return pickOfTheDay(filterByTradition(mitzvot, tradition), day, 'mitzvah');
}

/** One mitzvah by id; null if unknown. */
export function getMitzvah(id: string): Mitzvah | null {
  return mitzvot.find((m) => m.id === id) ?? null;
}

export function getShabbatFact(day: string, tradition: Tradition): Fact {
  return pickOfTheDay(filterByTradition(shabbatFacts, tradition), day, 'shabbat');
}

export function getKashrutFact(day: string, tradition: Tradition): Fact {
  return pickOfTheDay(filterByTradition(kashrutFacts, tradition), day, 'kashrut');
}

export function getFamilyFact(day: string, tradition: Tradition): Fact {
  return pickOfTheDay(filterByTradition(familyFacts, tradition), day, 'family');
}

export type FactKind = 'shabbat' | 'kashrut' | 'family';

const FACT_KINDS: FactKind[] = ['shabbat', 'kashrut', 'family'];
const FACT_POOLS: Record<FactKind, { facts: Fact[]; salt: string }> = {
  shabbat: { facts: shabbatFacts, salt: 'shabbat' },
  kashrut: { facts: kashrutFacts, salt: 'kashrut' },
  family: { facts: familyFacts, salt: 'family' },
};

/**
 * One interesting fact for Home: the Shabbat, Kashrut and Family facts take turns, day by day,
 * so every section still surfaces without several cards on the screen. Each section walks its own
 * shuffled order one step per turn (not per day), so all of its facts appear before any repeats.
 */
export function getFactOfDay(day: string, tradition: Tradition): { kind: FactKind; fact: Fact } {
  const dn = dayNumber(day);
  const kind = FACT_KINDS[((dn % 3) + 3) % 3];
  const { facts, salt } = FACT_POOLS[kind];
  return { kind, fact: pickAtIndex(filterByTradition(facts, tradition), Math.floor(dn / 3), salt) };
}
