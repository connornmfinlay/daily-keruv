import { buildTextsUrl, fetchText, RestWindowError, stripHtml } from '../sefaria';

const notRest = () => false;

function mockFetch(body: unknown, status = 200) {
  return jest.fn(async (_url: string) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }));
}

describe('stripHtml', () => {
  it('keeps <b>, <i>, <br> and removes everything else', () => {
    expect(stripHtml('<span class="x">Baruch <b>atah</b></span><br/><i>Hashem</i>')).toBe(
      'Baruch <b>atah</b><br><i>Hashem</i>',
    );
  });

  it('normalises kept tags, dropping attributes and case', () => {
    expect(stripHtml('<B style="a">x</B><I class="y">z</I><BR >')).toBe('<b>x</b><i>z</i><br>');
  });

  it('does not keep tags that merely start with b or i', () => {
    expect(stripHtml('<big>a</big><img src="x"><bdi>b</bdi><sup>1</sup>')).toBe('ab1');
  });
});

describe('buildTextsUrl', () => {
  it('requests hebrew and english, with optional version titles', () => {
    expect(buildTextsUrl('Genesis 1:1')).toBe(
      'https://www.sefaria.org/api/v3/texts/Genesis%201%3A1?version=hebrew&version=english',
    );
    expect(buildTextsUrl('Psalms 23', { versionEn: 'The Koren Jerusalem Siddur' })).toBe(
      'https://www.sefaria.org/api/v3/texts/Psalms%2023?version=hebrew&version=english%7CThe%20Koren%20Jerusalem%20Siddur',
    );
  });
});

describe('fetchText', () => {
  const body = {
    ref: 'Genesis 1:1-2',
    versions: [
      {
        language: 'he',
        actualLanguage: 'he',
        versionTitle: 'Miqra according to the Masorah',
        license: 'CC-BY-SA',
        text: ['<span>בְּרֵאשִׁית</span>', 'וְהָאָרֶץ'],
      },
      {
        language: 'en',
        actualLanguage: 'en',
        versionTitle: 'JPS 1985',
        license: 'CC-BY',
        text: [['In the <i>beginning</i><sup class="m">1</sup>'], 'The earth'],
      },
    ],
  };

  it('parses both languages, flattens nested text and strips HTML', async () => {
    const f = mockFetch(body);
    const t = await fetchText('Genesis 1:1-2', { isRestNow: notRest, fetch: f });
    expect(f).toHaveBeenCalledTimes(1);
    expect(t).toEqual({
      ref: 'Genesis 1:1-2',
      he: ['בְּרֵאשִׁית', 'וְהָאָרֶץ'],
      en: ['In the <i>beginning</i>1', 'The earth'],
      heVersion: 'Miqra according to the Masorah',
      enVersion: 'JPS 1985',
      license: 'CC-BY-SA / CC-BY',
    });
  });

  it('passes version titles in the URL', async () => {
    const f = mockFetch(body);
    await fetchText('Genesis 1', { isRestNow: notRest, fetch: f, versionHe: 'Tanach with Nikkud' });
    expect(f.mock.calls[0][0]).toContain('version=hebrew%7CTanach%20with%20Nikkud');
  });

  it('refuses to hit the network during a rest window', async () => {
    const f = mockFetch(body);
    await expect(fetchText('Genesis 1', { isRestNow: () => true, fetch: f })).rejects.toBeInstanceOf(
      RestWindowError,
    );
    expect(f).not.toHaveBeenCalled();
  });

  it('throws on HTTP errors', async () => {
    const f = mockFetch({}, 404);
    await expect(fetchText('Nope 1', { isRestNow: notRest, fetch: f })).rejects.toThrow('404');
  });

  // Sefaria answers 200 with no versions for an unknown version title, and 200 with `error` for
  // some bad refs: storing that would pin an empty section for good.
  it('throws when Sefaria returns no text at all', async () => {
    const empty = mockFetch({ versions: [] });
    await expect(fetchText('Genesis 1', { isRestNow: notRest, fetch: empty })).rejects.toThrow('No text');
    const blank = mockFetch({ versions: [{ language: 'he', text: ['', ['<br>']] }] });
    await expect(fetchText('Genesis 1', { isRestNow: notRest, fetch: blank })).rejects.toThrow('No text');
    const error = mockFetch({ error: 'Bad ref' });
    await expect(fetchText('Genesis 1', { isRestNow: notRest, fetch: error })).rejects.toThrow('Bad ref');
  });
});
