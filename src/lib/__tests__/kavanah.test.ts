import {
  PATHS,
  allLessons,
  currentPath,
  findLesson,
  foundationsPath,
  nextLesson,
  pathLessons,
  pathProgress,
  type Block,
  type Path,
} from '../kavanah';

const HEBREW = /[֐-׿]/;
const SECTIONS = ['shema', 'amidah', 'brachot', 'birkatHamazon'];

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

describe('foundations.json', () => {
  const path = foundationsPath;
  const units = path.units;
  const lessons = units.flatMap((u) => u.lessons);

  it('has bilingual path metadata', () => {
    expect(isText(path.id)).toBe(true);
    expectBilingual(path.titleEn, path.titleHe);
    expectBilingual(path.descriptionEn, path.descriptionHe);
  });

  it('has at least 4 units of at least 3 lessons', () => {
    expect(units.length).toBeGreaterThanOrEqual(4);
    units.forEach((u) => {
      expectBilingual(u.titleEn, u.titleHe);
      expect(u.lessons.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('has unique ids across path, units and lessons', () => {
    const ids = [path.id, ...units.map((u) => u.id), ...lessons.map((l) => l.id)];
    ids.forEach((id) => expect(isText(id)).toBe(true));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(lessons.map((l) => [l.id, l] as const))('lesson %s is well-formed', (_id, l) => {
    expectBilingual(l.titleEn, l.titleHe);
    expect(l.minutes).toBeGreaterThan(0);
    expect(l.xp).toBeGreaterThan(0);
    if (l.relatedPrayer !== undefined) expect(SECTIONS).toContain(l.relatedPrayer);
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

const lesson = (id: string) => ({ id, titleEn: id, titleHe: id, minutes: 1, xp: 1, blocks: [] });
const fixture: Path = {
  id: 'p',
  titleEn: 'P',
  titleHe: 'P',
  descriptionEn: '',
  descriptionHe: '',
  units: [
    { id: 'u1', titleEn: '', titleHe: '', lessons: [lesson('a'), lesson('b')] },
    { id: 'u2', titleEn: '', titleHe: '', lessons: [lesson('c')] },
  ],
};

describe('nextLesson', () => {
  it('returns the first lesson when nothing is done', () => {
    expect(nextLesson(fixture, [])?.id).toBe('a');
  });

  it('returns the first incomplete lesson in order, crossing units', () => {
    expect(nextLesson(fixture, ['a', 'b'])?.id).toBe('c');
  });

  it('fills gaps before later lessons', () => {
    expect(nextLesson(fixture, new Set(['a', 'c']))?.id).toBe('b');
  });

  it('returns null when all lessons are complete', () => {
    expect(nextLesson(fixture, ['a', 'b', 'c', 'x'])).toBeNull();
  });
});

describe('pathProgress', () => {
  it('is zero with nothing done', () => {
    expect(pathProgress(fixture, [])).toEqual({ completed: 0, total: 3, fraction: 0 });
  });

  it('ignores ids from other paths and duplicates', () => {
    expect(pathProgress(fixture, ['a', 'a', 'zzz'])).toEqual({
      completed: 1,
      total: 3,
      fraction: 1 / 3,
    });
  });

  it('is 1 when complete', () => {
    expect(pathProgress(fixture, ['a', 'b', 'c']).fraction).toBe(1);
  });

  it('handles an empty path', () => {
    expect(pathProgress({ ...fixture, units: [] }, [])).toEqual({
      completed: 0,
      total: 0,
      fraction: 0,
    });
  });
});

describe('paths registry', () => {
  it('has unique lesson ids across all paths, foundations first', () => {
    const ids = allLessons().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(PATHS[0]).toBe(foundationsPath);
  });

  it('findLesson looks across paths', () => {
    const l = pathLessons(foundationsPath)[0];
    expect(findLesson(l.id)).toEqual({ path: foundationsPath, lesson: l });
    expect(findLesson('nope')).toBeUndefined();
  });

  it('currentPath defaults to foundations for null or unknown ids', () => {
    expect(currentPath(null, [])).toBe(foundationsPath);
    expect(currentPath('missing', [])).toBe(foundationsPath);
    expect(currentPath(foundationsPath.id, [])).toBe(foundationsPath);
  });

  it('currentPath moves to the first unfinished path when the chosen one is done', () => {
    const done = pathLessons(foundationsPath).map((l) => l.id);
    const expected = PATHS.find((p) => pathLessons(p).some((l) => !done.includes(l.id))) ?? foundationsPath;
    expect(currentPath(foundationsPath.id, done)).toBe(expected);
    expect(currentPath(foundationsPath.id, allLessons().map((l) => l.id))).toBe(foundationsPath);
  });
});
