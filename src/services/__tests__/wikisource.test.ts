import { RestWindowError } from '../sefaria';
import {
  buildParseUrl,
  fetchWikisourcePage,
  gematria,
  mishnahBerurahPage,
  paragraphsFromHtml,
  WIKISOURCE_REF_PREFIX,
} from '../wikisource';

function mockFetch(body: unknown, status = 200) {
  return jest.fn(async (_url: string) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }));
}

describe('gematria', () => {
  it.each([
    [1, 'א'],
    [10, 'י'],
    [11, 'יא'],
    [15, 'טו'],
    [16, 'טז'],
    [20, 'כ'],
    [100, 'ק'],
    [115, 'קטו'],
    [116, 'קטז'],
    [186, 'קפו'],
    [400, 'ת'],
    [500, 'תק'],
    [697, 'תרצז'],
  ])('%i → %s', (n, he) => {
    expect(gematria(n)).toBe(he);
  });

  it('rejects numbers out of range', () => {
    expect(() => gematria(0)).toThrow(RangeError);
    expect(() => gematria(1000)).toThrow(RangeError);
    expect(() => gematria(1.5)).toThrow(RangeError);
  });
});

describe('mishnahBerurahPage', () => {
  it('names the Wikisource page with the siman in Hebrew letters', () => {
    expect(mishnahBerurahPage(1)).toBe('משנה ברורה על אורח חיים א');
    expect(mishnahBerurahPage(186)).toBe('משנה ברורה על אורח חיים קפו');
  });
});

describe('buildParseUrl', () => {
  it('asks the MediaWiki parse API for the page text', () => {
    const url = buildParseUrl('משנה ברורה על אורח חיים א');
    expect(url.startsWith('https://he.wikisource.org/w/api.php?action=parse&page=')).toBe(true);
    expect(url).toContain(encodeURIComponent('משנה ברורה על אורח חיים א'));
    expect(url).toContain('prop=text');
    expect(url).toContain('format=json');
  });
});

describe('paragraphsFromHtml', () => {
  it('keeps paragraph text, drops references, styles and empty blocks, decodes entities', () => {
    const html =
      '<div class="mw-parser-output"><style>.x{}</style>' +
      '<p><b>(א)</b> יתגבר&nbsp;כארי<sup class="reference"><a>[1]</a></sup> &amp; עוד</p>' +
      '<p>\n</p><dl><dd>שני &#1488;</dd></dl></div>';
    expect(paragraphsFromHtml(html)).toEqual(['<b>(א)</b> יתגבר כארי & עוד', 'שני א']);
  });
});

describe('fetchWikisourcePage', () => {
  const notRest = () => false;

  it('returns Hebrew-only text with the Wikisource licence', async () => {
    const fetch = mockFetch({ parse: { title: 'x', text: '<p>אחד</p><p>שתיים</p>' } });
    const text = await fetchWikisourcePage('עמוד', { isRestNow: notRest, fetch });
    expect(fetch).toHaveBeenCalledWith(buildParseUrl('עמוד'));
    expect(text).toEqual({
      ref: `${WIKISOURCE_REF_PREFIX}עמוד`,
      he: ['אחד', 'שתיים'],
      en: [],
      heVersion: 'Hebrew Wikisource',
      license: 'CC-BY-SA 4.0',
    });
  });

  it('refuses the network during a rest window', async () => {
    const fetch = mockFetch({});
    await expect(fetchWikisourcePage('x', { isRestNow: () => true, fetch })).rejects.toBeInstanceOf(
      RestWindowError,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('throws on HTTP errors and missing pages', async () => {
    await expect(fetchWikisourcePage('x', { isRestNow: notRest, fetch: mockFetch({}, 500) })).rejects.toThrow(
      /500/,
    );
    await expect(
      fetchWikisourcePage('x', { isRestNow: notRest, fetch: mockFetch({ error: { code: 'missingtitle' } }) }),
    ).rejects.toThrow(/missingtitle/);
  });
});
