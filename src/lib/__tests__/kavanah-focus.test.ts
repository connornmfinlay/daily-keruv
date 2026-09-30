import focusJson from '@/content/kavanah/focus.json';

import type { Block, Path } from '../kavanah';
import { SERVICE_IDS, siddurContent } from '../siddur';

const path = focusJson as Path;
const lessons = path.units.flatMap((u) => u.lessons);
const HEBREW = /[֐-׿]/;

const SECTION_IDS = new Set<string>(
  (['ashkenaz', 'edot'] as const).flatMap((n) =>
    SERVICE_IDS.flatMap((s) => siddurContent(n).services[s]?.map((sec) => sec.id) ?? []),
  ),
);

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

function expectBilingual(en: unknown, he: unknown) {
  expect(isText(en)).toBe(true);
  expect(isText(he)).toBe(true);
  expect(he).toMatch(HEBREW);
}

function expectBlock(b: Block) {
  switch (b.type) {
    case 'text':
    case 'practice':
      expectBilingual(b.en, b.he);
      break;
    case 'source':
      expect(isText(b.ref)).toBe(true);
      expectBilingual(b.en, b.he);
      break;
    case 'reflect':
      expectBilingual(b.promptEn, b.promptHe);
      break;
    case 'quiz':
      expectBilingual(b.questionEn, b.questionHe);
      expectBilingual(b.explainEn, b.explainHe);
      expect(b.options.length).toBeGreaterThanOrEqual(2);
      b.options.forEach((o) => expectBilingual(o.en, o.he));
      expect(Number.isInteger(b.answer)).toBe(true);
      expect(b.answer).toBeGreaterThanOrEqual(0);
      expect(b.answer).toBeLessThan(b.options.length);
      break;
    default:
      throw new Error(`unknown block type: ${(b as { type: unknown }).type}`);
  }
}

describe('focus.json', () => {
  it('has bilingual path metadata and id "focus"', () => {
    expect(path.id).toBe('focus');
    expectBilingual(path.titleEn, path.titleHe);
    expectBilingual(path.descriptionEn, path.descriptionHe);
  });

  it('has 3-4 units and 10-14 lessons', () => {
    expect(path.units.length).toBeGreaterThanOrEqual(3);
    expect(path.units.length).toBeLessThanOrEqual(4);
    expect(lessons.length).toBeGreaterThanOrEqual(10);
    expect(lessons.length).toBeLessThanOrEqual(14);
    path.units.forEach((u) => expectBilingual(u.titleEn, u.titleHe));
  });

  it('uses unique ids prefixed "focus-"', () => {
    const ids = [...path.units.map((u) => u.id), ...lessons.map((l) => l.id)];
    ids.forEach((id) => expect(id.startsWith('focus-')).toBe(true));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(lessons.map((l) => [l.id, l] as const))('%s is well formed', (_id, l) => {
    expectBilingual(l.titleEn, l.titleHe);
    expect(l.xp).toBe(20);
    expect(l.minutes).toBeGreaterThan(0);
    l.blocks.forEach(expectBlock);
    const types = new Set(l.blocks.map((b) => b.type));
    for (const t of ['text', 'source', 'reflect', 'practice'] as const) expect(types.has(t)).toBe(true);
    if (l.relatedPrayer !== undefined) expect(SECTION_IDS.has(l.relatedPrayer)).toBe(true);
  });
});
