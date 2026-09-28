import familyFacts from '../../content/familyFacts.json';
import kashrutFacts from '../../content/kashrutFacts.json';
import kashrutGuide from '../../content/kashrutGuide.json';
import mitzvot from '../../content/mitzvot.json';
import shabbatFacts from '../../content/shabbatFacts.json';
import shabbatGuide from '../../content/shabbatGuide.json';

const HEBREW = /[֐-׿]/;
const CATEGORIES = ['daily', 'shabbat', 'kashrut', 'between-people', 'prayer', 'holidays'];
const TRADITIONS = ['ashkenazi', 'sephardi'];

type Json = Record<string, unknown>;

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

function expectBilingual(en: unknown, he: unknown) {
  expect(isText(en)).toBe(true);
  expect(isText(he)).toBe(true);
  expect(he).toMatch(HEBREW);
}

function expectUniqueIds(items: Json[]) {
  const ids = items.map((i) => i.id);
  ids.forEach((id) => expect(isText(id)).toBe(true));
  expect(new Set(ids).size).toBe(ids.length);
}

describe('mitzvot.json', () => {
  const items = mitzvot as Json[];

  it('has at least 30 entries with unique ids', () => {
    expect(items.length).toBeGreaterThanOrEqual(30);
    expectUniqueIds(items);
  });

  it.each(items.map((m) => [m.id, m] as const))('%s is well formed', (_id, m) => {
    expectBilingual(m.titleEn, m.titleHe);
    expectBilingual(m.summaryEn, m.summaryHe);
    expect(isText(m.source)).toBe(true);
    expect(CATEGORIES).toContain(m.category);
    if (m.traditionNote !== undefined) {
      const note = m.traditionNote as Json;
      const keys = Object.keys(note);
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) {
        expect(TRADITIONS).toContain(key);
        const text = note[key] as Json;
        expectBilingual(text.en, text.he);
      }
    }
  });
});

describe.each([
  ['shabbatFacts.json', shabbatFacts as Json[]],
  ['kashrutFacts.json', kashrutFacts as Json[]],
  ['familyFacts.json', familyFacts as Json[]],
])('%s', (_name, items) => {
  it('has at least 20 entries with unique ids', () => {
    expect(items.length).toBeGreaterThanOrEqual(20);
    expectUniqueIds(items);
  });

  it.each(items.map((f) => [f.id, f] as const))('%s is well formed', (_id, f) => {
    expectBilingual(f.en, f.he);
    if (f.source !== undefined) expect(isText(f.source)).toBe(true);
    if (f.tradition !== undefined) expect(TRADITIONS).toContain(f.tradition);
  });

  it('includes both Ashkenazi and Sephardi items', () => {
    const tags = new Set(items.map((f) => f.tradition));
    expect(tags).toContain('ashkenazi');
    expect(tags).toContain('sephardi');
  });
});

describe.each([
  [
    'shabbatGuide.json',
    shabbatGuide as Json[],
    ['preparing', 'candle-lighting', 'kiddush', 'melachot', 'muktzeh', 'havdalah', 'asking-a-rabbi'],
  ],
  [
    'kashrutGuide.json',
    kashrutGuide as Json[],
    [
      'kosher-animals',
      'shechita-supervision',
      'meat-and-dairy',
      'kitchen',
      'checking-produce',
      'pesach-kitniyot',
      'eating-out',
    ],
  ],
])('%s', (_name, topics, requiredIds) => {
  it('has the required topics with unique ids', () => {
    expectUniqueIds(topics);
    expect(topics.map((t) => t.id)).toEqual(expect.arrayContaining(requiredIds));
  });

  it.each(topics.map((t) => [t.id, t] as const))('%s is well formed', (_id, t) => {
    expect(Object.keys(t).sort()).toEqual(['id', 'items', 'titleEn', 'titleHe']);
    expectBilingual(t.titleEn, t.titleHe);
    const items = t.items as Json[];
    expect(items.length).toBeGreaterThanOrEqual(3);
    for (const item of items) {
      expectBilingual(item.en, item.he);
      if (item.source !== undefined) expect(isText(item.source)).toBe(true);
      if (item.tradition !== undefined) expect(TRADITIONS).toContain(item.tradition);
    }
  });

  it('includes both Ashkenazi and Sephardi items', () => {
    const tags = new Set(topics.flatMap((t) => (t.items as Json[]).map((i) => i.tradition)));
    expect(tags).toContain('ashkenazi');
    expect(tags).toContain('sephardi');
  });
});

describe('kashrutGuide.json tradition-aware topics', () => {
  it.each(['meat-and-dairy', 'pesach-kitniyot'])('%s has items for both traditions', (id) => {
    const topic = (kashrutGuide as Json[]).find((t) => t.id === id) as Json;
    const tags = (topic.items as Json[]).map((i) => i.tradition);
    expect(tags).toContain('ashkenazi');
    expect(tags).toContain('sephardi');
  });
});
