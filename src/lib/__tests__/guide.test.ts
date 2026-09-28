import { getGuide, getGuideTopic, getKashrutQuestions, isGuideSection } from '../guide';

describe('guide', () => {
  it('recognises the sections', () => {
    expect(isGuideSection('shabbat')).toBe(true);
    expect(isGuideSection('kashrut')).toBe(true);
    expect(isGuideSection('family')).toBe(true);
    expect(isGuideSection('siddur')).toBe(false);
    expect(isGuideSection(undefined)).toBe(false);
  });

  it('lists topics for a section', () => {
    const ids = getGuide('kashrut', 'ashkenazi').map((t) => t.id);
    expect(ids).toContain('meat-and-dairy');
    expect(ids).toContain('pesach-kitniyot');
  });

  it('filters topic items by tradition', () => {
    const ash = getGuideTopic('kashrut', 'pesach-kitniyot', 'ashkenazi');
    const seph = getGuideTopic('kashrut', 'pesach-kitniyot', 'sephardi');
    expect(ash?.items.every((i) => i.tradition !== 'sephardi')).toBe(true);
    expect(seph?.items.every((i) => i.tradition !== 'ashkenazi')).toBe(true);
    expect(ash?.items.some((i) => i.tradition === 'ashkenazi')).toBe(true);
    expect(seph?.items.some((i) => i.tradition === 'sephardi')).toBe(true);
  });

  it('keeps untagged items for both traditions', () => {
    const ash = getGuideTopic('shabbat', 'asking-a-rabbi', 'ashkenazi');
    const seph = getGuideTopic('shabbat', 'asking-a-rabbi', 'sephardi');
    expect(ash?.items.length).toBeGreaterThan(0);
    expect(ash?.items).toEqual(seph?.items);
  });

  it('returns null for an unknown topic', () => {
    expect(getGuideTopic('shabbat', 'nope', 'sephardi')).toBeNull();
  });
});

describe('kashrut questions', () => {
  it('has both languages and unique ids, and links only to real topics', () => {
    const all = [...getKashrutQuestions('ashkenazi'), ...getKashrutQuestions('sephardi')];
    const ids = new Set(all.map((q) => q.id));
    const topics = new Set(getGuide('kashrut', 'ashkenazi').map((t) => t.id));
    for (const q of all) {
      expect(q.qEn && q.qHe && q.aEn && q.aHe).toBeTruthy();
      if (q.topic) expect(topics.has(q.topic)).toBe(true);
    }
    expect(ids.size).toBeGreaterThan(10);
  });

  it('keeps only the questions for the chosen tradition', () => {
    const ash = getKashrutQuestions('ashkenazi').map((q) => q.id);
    const seph = getKashrutQuestions('sephardi').map((q) => q.id);
    expect(ash).toContain('wait-ashkenazi');
    expect(ash).not.toContain('wait-sephardi');
    expect(seph).toContain('wait-sephardi');
    expect(seph).not.toContain('wait-ashkenazi');
    expect(ash).toContain('start-small');
    expect(seph).toContain('start-small');
  });
});

describe('family guide', () => {
  const ash = getGuide('family', 'ashkenazi');
  const seph = getGuide('family', 'sephardi');

  it('has unique topic ids and both languages on every topic and item', () => {
    const ids = ash.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const topic of ash.concat(seph)) {
      expect(topic.titleEn && topic.titleHe).toBeTruthy();
      expect(topic.items.length).toBeGreaterThan(0);
      for (const item of topic.items) expect(item.en.trim() && item.he.trim()).toBeTruthy();
    }
  });

  it('covers the planned topics', () => {
    expect(ash.map((t) => t.id)).toEqual(
      expect.arrayContaining([
        'jewish-home',
        'mezuzah',
        'tzedakah-home',
        'hospitality',
        'shabbat-holidays-family',
        'blessing-children',
        'marriage',
        'family-purity',
        'raising-children',
        'kosher-home-together',
        'interfaith-conversion',
      ]),
    );
  });

  it('filters the Friday-night blessing by tradition', () => {
    const a = getGuideTopic('family', 'blessing-children', 'ashkenazi');
    const s = getGuideTopic('family', 'blessing-children', 'sephardi');
    expect(a?.items.some((i) => i.tradition === 'ashkenazi')).toBe(true);
    expect(a?.items.some((i) => i.tradition === 'sephardi')).toBe(false);
    expect(s?.items.some((i) => i.tradition === 'sephardi')).toBe(true);
    expect(s?.items.some((i) => i.tradition === 'ashkenazi')).toBe(false);
  });

  it('opens the family purity overview with a kind framing sentence and cites sources', () => {
    const topic = getGuideTopic('family', 'family-purity', 'ashkenazi');
    expect(topic?.items[0].en).toMatch(/private and personal/);
    expect(topic?.items[0].he).toMatch(/פרטי ואישי/);
    expect(topic?.items.some((i) => i.source)).toBe(true);
  });
});
