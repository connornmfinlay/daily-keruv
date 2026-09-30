import amidahJson from '../../content/kavanah/amidah.json';
import type { Block, Path } from '../kavanah';
import { siddurContent } from '../siddur';

const path = amidahJson as unknown as Path;
const HEBREW = /[֐-׿]/;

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

const sectionIds = new Set(
  (['ashkenaz', 'edot'] as const).flatMap((n) =>
    Object.values(siddurContent(n).services).flatMap((sections) => sections.map((s) => s.id)),
  ),
);

describe('amidah.json kavanah path', () => {
  const units = path.units;
  const lessons = units.flatMap((u) => u.lessons);

  it('has id amidah and bilingual metadata', () => {
    expect(path.id).toBe('amidah');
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

  it('has unique ids prefixed amidah-', () => {
    const ids = [...units.map((u) => u.id), ...lessons.map((l) => l.id)];
    ids.forEach((id) => expect(id.startsWith('amidah-')).toBe(true));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every lesson 20 xp, ~5 minutes and the required blocks', () => {
    lessons.forEach((l) => {
      expectBilingual(l.titleEn, l.titleHe);
      expect(l.xp).toBe(20);
      expect(l.minutes).toBe(5);
      const types = l.blocks.map((b) => b.type);
      ['text', 'source', 'reflect', 'practice'].forEach((t) => expect(types).toContain(t));
      l.blocks.forEach(expectBlock);
    });
  });

  it('links lessons only to valid amidah siddur sections', () => {
    lessons.forEach((l) => {
      expect(l.relatedPrayer).toBeDefined();
      expect(sectionIds.has(l.relatedPrayer!)).toBe(true);
      expect(l.relatedPrayer!.startsWith('amidah')).toBe(true);
    });
  });
});
