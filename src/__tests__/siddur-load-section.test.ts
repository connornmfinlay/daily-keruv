import { loadSection } from '../components/siddur/useSectionTexts';
import { siddurContent } from '../lib/siddur';

jest.mock('../state/textStore', () => ({ getTextStore: () => null }));

describe('loadSection with an empty stored text', () => {
  const halfKaddish = siddurContent('ashkenaz').services.shacharit.find((x) => x.id === 'halfKaddish')!;

  it('treats a stored text with no Hebrew as not downloaded, not as an empty section', async () => {
    let he: string[] = [];
    const store = {
      has: jest.fn(async () => true),
      get: jest.fn(async (ref: string) => ({ ref, he, en: ['Exalted'] })),
    };
    expect(await loadSection(store, 'ashkenaz', halfKaddish)).toBeNull();
    he = ['<b>יִתְגַּדַּל</b>'];
    expect(await loadSection(store, 'ashkenaz', halfKaddish)).toEqual({
      he: ['<b>יִתְגַּדַּל</b>'],
      en: ['Exalted'],
    });
  });
});
