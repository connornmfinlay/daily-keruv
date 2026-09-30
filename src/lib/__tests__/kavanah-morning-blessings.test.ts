import morningBlessingsJson from '@/content/kavanah/morning-blessings.json';

import { pathLessons, type Block, type Path } from '../kavanah';
import { siddurContent } from '../siddur';

const path = morningBlessingsJson as Path;
const HEBREW = /[֐-׿]/;
const SECTION_IDS = new Set<string>(
  (['ashkenaz', 'edot'] as const).flatMap((n) =>
    Object.values(siddurContent(n).services).flatMap((sections) => sections.map((s) => s.id)),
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

describe('morning-blessings kavanah path', () => {
  const lessons = pathLessons(path);

  it('has the path id and bilingual titles', () => {
    expect(path.id).toBe('morning-blessings');
    expectBilingual(path.titleEn, path.titleHe);
    expectBilingual(path.descriptionEn, path.descriptionHe);
  });

  it('has 3-4 units and 10-14 lessons', () => {
    expect(path.units.length).toBeGreaterThanOrEqual(3);
    expect(path.units.length).toBeLessThanOrEqual(4);
    expect(lessons.length).toBeGreaterThanOrEqual(10);
    expect(lessons.length).toBeLessThanOrEqual(14);
    path.units.forEach((u) => {
      expectBilingual(u.titleEn, u.titleHe);
      expect(u.id.startsWith('morning-blessings-')).toBe(true);
    });
  });

  it('uses unique, prefixed ids', () => {
    const ids = [...path.units.map((u) => u.id), ...lessons.map((l) => l.id)];
    ids.forEach((id) => expect(id.startsWith('morning-blessings-')).toBe(true));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every lesson the required blocks, all bilingual', () => {
    lessons.forEach((l) => {
      expectBilingual(l.titleEn, l.titleHe);
      expect(l.xp).toBe(20);
      expect(l.minutes).toBe(5);
      const types = new Set(l.blocks.map((b) => b.type));
      ['text', 'source', 'reflect', 'practice'].forEach((t) => expect(types).toContain(t));
      l.blocks.forEach(expectBlock);
    });
  });

  it('links lessons only to real siddur sections', () => {
    lessons.forEach((l) => {
      if (l.relatedPrayer !== undefined) expect(SECTION_IDS.has(l.relatedPrayer)).toBe(true);
    });
    expect(lessons.filter((l) => l.relatedPrayer).length).toBeGreaterThan(0);
  });
});
