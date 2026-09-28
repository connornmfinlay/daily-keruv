import { FORBIDDEN_EN, FORBIDDEN_HE } from '../../lib/familyPurity';
import fpEn from '../familyPurity.en.json';
import fpHe from '../familyPurity.he.json';
import i18n from '../index';

function flatten(obj: Record<string, unknown>, prefix = ''): [string, string][] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return value !== null && typeof value === 'object'
      ? flatten(value as Record<string, unknown>, path)
      : [[path, String(value)] as [string, string]];
  });
}

const en = flatten(fpEn);
const he = flatten(fpHe);

describe('family purity strings', () => {
  it('en and he have identical key sets and no empty strings', () => {
    expect(he.map(([k]) => k).sort()).toEqual(en.map(([k]) => k).sort());
    for (const [, v] of [...en, ...he]) expect(v.length).toBeGreaterThan(0);
  });

  it('are reachable under the fp key in both languages', () => {
    expect(i18n.t('fp.notification.body', { lng: 'en' })).toBe('You have a private reminder.');
    expect(i18n.t('fp.notification.body', { lng: 'he' })).toBe('יש לך תזכורת פרטית.');
  });

  // Language rules (spec 2.3): the helper never names a status and never tells anyone what to do.
  it.each(FORBIDDEN_EN)('English strings never use the word "%s"', (word) => {
    const pattern = new RegExp(`\\b${word}\\b`, 'i');
    const hits = en.filter(([, v]) => pattern.test(v)).map(([k]) => k);
    expect(hits).toEqual([]);
  });

  it.each(FORBIDDEN_HE)('Hebrew strings never use "%s"', (word) => {
    const hits = he.filter(([, v]) => v.includes(word)).map(([k]) => k);
    expect(hits).toEqual([]);
  });

  it('carries the "ask your rabbi" line in the footer and the intro', () => {
    expect(fpEn.disclaimer).toMatch(/Ask your rabbi or yoetzet halacha/);
    expect(fpHe.disclaimer).toMatch(/שאלו את הרב או את היועצת/);
    expect(fpEn.intro.b7).toMatch(/ask your rabbi/i);
  });

  it('uses one neutral text for every reminder, with no feature words', () => {
    expect(fpEn.notification.body).not.toMatch(/purity|niddah|mikveh|hefsek|cycle|date/i);
    expect(fpHe.notification.body).not.toMatch(/טהרה|נידה|מקווה|הפסק|תאריך/);
  });
});
