import everydayJson from '@/content/kavanah/everyday.json';

import type { Block, Path } from '../kavanah';
import { SERVICE_IDS, siddurContent } from '../siddur';

const path = everydayJson as Path;
const units = path.units;
const lessons = units.flatMap((u) => u.lessons);

const HEBREW = /[֐-׿]/;
const SECTION_IDS = new Set(
  (['ashkenaz', 'edot'] as const).flatMap((n) =>
    SERVICE_IDS.flatMap((s) => (siddurContent(n).services[s] ?? []).map((sec) => sec.id)),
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

describe('everyday.json', () => {
  it('has id everyday and bilingual metadata', () => {
    expect(path.id).toBe('everyday');
    expectBilingual(path.titleEn, path.titleHe);
    expectBilingual(path.descriptionEn, path.descriptionHe);
  });

  it('has 3-4 units and 10-14 lessons', () => {
    expect(units.length).toBeGreaterThanOrEqual(3);
    expect(units.length).toBeLessThanOrEqual(4);
    expect(lessons.length).toBeGreaterThanOrEqual(10);
    expect(lessons.length).toBeLessThanOrEqual(14);
    units.forEach((u) => expectBilingual(u.titleEn, u.titleHe));
  });

  it('has unique ids prefixed with everyday-', () => {
    const ids = [...units.map((u) => u.id), ...lessons.map((l) => l.id)];
    ids.forEach((id) => expect(id.startsWith('everyday-')).toBe(true));
    expect(new Set([path.id, ...ids]).size).toBe(ids.length + 1);
  });

  it.each(lessons.map((l) => [l.id, l] as const))('lesson %s is well-formed', (_id, l) => {
    expectBilingual(l.titleEn, l.titleHe);
    expect(l.minutes).toBeGreaterThan(0);
    expect(l.xp).toBe(20);
    if (l.relatedPrayer !== undefined) expect(SECTION_IDS.has(l.relatedPrayer)).toBe(true);
    const types = l.blocks.map((b) => b.type);
    expect(types[0]).toBe('text');
    expect(types).toContain('source');
    expect(types).toContain('reflect');
    expect(types).toContain('practice');
    l.blocks.forEach(expectBlock);
  });

  it('includes at least one quiz per unit', () => {
    units.forEach((u) => {
      const quizzes = u.lessons.flatMap((l) => l.blocks).filter((b) => b.type === 'quiz');
      expect(quizzes.length).toBeGreaterThanOrEqual(1);
    });
  });
});
