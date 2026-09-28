import {
  buildSearchIndex,
  getSearchIndex,
  groupResults,
  normalize,
  search,
  SEARCH_TYPES,
} from '../search';

const ash = buildSearchIndex('ashkenazi');
const seph = buildSearchIndex('sephardi');

const keys = (index: typeof ash, q: string) => search(index, q).map((r) => r.entry.key);

describe('normalize', () => {
  it('drops case, accents, nikud and taamim', () => {
    expect(normalize('Café  SHEMA!')).toBe('cafe shema');
    expect(normalize('שְׁמַע יִשְׂרָאֵל')).toBe('שמע ישראל');
    expect(normalize('בְּרֵאשִׁ֖ית')).toBe('בראשית');
  });

  it('splits maqaf-joined words and hyphens, and joins apostrophes', () => {
    expect(normalize('על־כן')).toBe('על כן');
    expect(normalize('Lech-Lecha')).toBe('lech lecha');
    expect(normalize("Sh'lach")).toBe('shlach');
    expect(normalize("ה' אחד")).toBe('ה אחד');
  });
});

describe('search', () => {
  it('indexes every kind of bundled content', () => {
    const types = new Set(ash.entries.map((e) => e.type));
    for (const t of SEARCH_TYPES) expect(types).toContain(t);
    expect(ash.entries.filter((e) => e.type === 'parsha')).toHaveLength(54);
  });

  it('finds English words ignoring case and accents', () => {
    expect(keys(ash, 'SHEMA')).toContain('mitzvah::shema');
    expect(keys(ash, 'tefíllin')).toContain('mitzvah::tefillin');
  });

  it('finds Hebrew ignoring nikud on either side', () => {
    expect(keys(ash, 'תפילין')).toContain('mitzvah::tefillin');
    expect(keys(ash, 'תְּפִילִין')).toEqual(keys(ash, 'תפילין'));
    expect(keys(ash, 'בראשית')).toContain('parsha::Bereshit');
  });

  it('matches maqaf-joined words and apostrophes', () => {
    expect(keys(ash, 'lech lecha')).toContain('parsha::Lech-Lecha');
    expect(keys(ash, 'shlach')).toContain("parsha::Sh'lach");
  });

  it('requires every word and ignores too-short queries', () => {
    expect(search(ash, 'shema zzzzqqq')).toHaveLength(0);
    expect(search(ash, 'a')).toHaveLength(0);
    expect(search(ash, '   ')).toHaveLength(0);
  });

  it('ranks title matches above body matches', () => {
    const results = search(ash, 'shema');
    const firstBody = results.findIndex((r) => !r.entry.titleNorm.includes('shema'));
    const lastTitle = results.map((r) => r.entry.titleNorm.includes('shema')).lastIndexOf(true);
    expect(results[0].entry.titleNorm).toContain('shema');
    expect(firstBody === -1 || lastTitle < firstBody).toBe(true);
  });

  it('groups results in display order', () => {
    const groups = groupResults(search(ash, 'shabbat'));
    expect(groups.length).toBeGreaterThan(1);
    const order = groups.map((g) => SEARCH_TYPES.indexOf(g.type));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    for (const g of groups) for (const r of g.results) expect(r.entry.type).toBe(g.type);
  });

  it('finds family purity in the Family guide overview', () => {
    const hits = search(ash, 'family purity');
    expect(hits.some((r) => r.entry.section === 'family')).toBe(true);
  });

  it('hides items for the other tradition', () => {
    expect(keys(ash, 'kitniyot')).toContain('question:kashrut:kitniyot-ashkenazi');
    expect(keys(ash, 'kitniyot')).not.toContain('question:kashrut:kitniyot-sephardi');
    expect(keys(seph, 'kitniyot')).toContain('question:kashrut:kitniyot-sephardi');
    expect(keys(seph, 'kitniyot')).not.toContain('question:kashrut:kitniyot-ashkenazi');
  });

  it('leads a kashrut question to its topic, or the guide when it has none', () => {
    const q = search(ash, 'kitniyot').find((r) => r.entry.key === 'question:kashrut:kitniyot-ashkenazi');
    expect(q?.entry.target).toEqual({ kind: 'topic', section: 'kashrut', id: 'pesach-kitniyot' });
    const start = ash.entries.find((e) => e.key === 'question:kashrut:start-small');
    expect(start?.target).toEqual({ kind: 'guide' });
  });

  it('builds quickly and caches per tradition', () => {
    const t0 = Date.now();
    const fresh = buildSearchIndex('ashkenazi');
    search(fresh, 'shabbat candles');
    expect(Date.now() - t0).toBeLessThan(2000);
    expect(getSearchIndex('ashkenazi')).toBe(getSearchIndex('ashkenazi'));
    expect(getSearchIndex('sephardi').tradition).toBe('sephardi');
  });
});
