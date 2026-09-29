import {
  displayText, groupHighlights, highlightTarget, matchesHighlight, normalizeQuote, rangesForSegment, resolveAnchor,
  styledWords, tanakhHighlightBookId, tanakhTitleOf, tokenizeSegment, type Anchor, type Highlight,
} from '../highlights';

const anchor: Anchor = { ref: 'Genesis 1', segment: 0, lang: 'he', start: 0, end: 1, quote: 'בראשית ברא' };
const highlight = (id: string, start: number, end: number, createdAt: number): Highlight => ({
  id, anchor: { ...anchor, start, end }, color: 'gold', bookId: 'tanakh', createdAt, updatedAt: createdAt, shared: false,
});

it('tokenizes parsed runs without markup or footnotes and keeps punctuation', () => {
  expect(tokenizeSegment('Hel<b>lo</b>, world!<sup class="footnote-marker">1</sup><i class="footnote">omit me</i><br>Again.', 'en'))
    .toEqual([{ index: 0, text: 'Hello,' }, { index: 1, text: 'world!' }, { index: 2, text: 'Again.' }]);
  expect(tokenizeSegment(' \n ', 'en')).toEqual([]);
});

it('splits maqaf and preserves source indexes across display preferences', () => {
  const tokens = tokenizeSegment('אֶת־הָאָ֖רֶץ׃', 'he');
  expect(tokens.map((t) => t.text)).toEqual(['אֶת', 'הָאָ֖רֶץ׃']);
  expect(tokens.map((t) => displayText(t, false))).toEqual(['את', 'הארץ׃']);
  expect(displayText(tokens[1], true, false)).toBe('הָאָרֶץ׃');
  expect(tokens.map((t) => t.index)).toEqual([0, 1]);
  expect(displayText(tokens[1])).toBe('הָאָ֖רֶץ׃');
});

it('resolves original or moved quotes ignoring Hebrew marks and maqaf', () => {
  expect(resolveAnchor(anchor, 'בְּרֵאשִׁית בָּרָא')).toEqual({ start: 0, end: 1 });
  expect(resolveAnchor(anchor, 'חדש בְּרֵאשִׁית־בָּרָא')).toEqual({ start: 1, end: 2 });
  expect(resolveAnchor(anchor, 'בראשית אחר')).toBeNull();
  expect(resolveAnchor({ ...anchor, quote: '' }, '')).toBeNull();
});

it('keeps paseq as its own word in quotes and tokens', () => {
  const html = 'וַיִּקְרָ֨א אֱלֹהִ֤ים ׀ לָאוֹר֙ י֔וֹם';
  expect(tokenizeSegment(html, 'he').map((t) => t.text)[2]).toBe('׀');
  const quote = normalizeQuote('אֱלֹהִ֤ים ׀ לָאוֹר֙');
  expect(quote).toBe('אלהים ׀ לאור');
  const paseq = { ...anchor, start: 1, end: 3, quote };
  expect(resolveAnchor(paseq, html)).toEqual({ start: 1, end: 3 });
  expect(resolveAnchor({ ...paseq, start: 0 }, `עוד ${html}`)).toEqual({ start: 2, end: 4 });
  expect(resolveAnchor({ ...anchor, start: 2, end: 2, quote: normalizeQuote('׀') }, html))
    .toEqual({ start: 2, end: 2 });
});

it('prefers original indexes for repeated quotes and matches whole words', () => {
  const en = { ...anchor, lang: 'en' as const, start: 2, end: 3, quote: 'a word' };
  expect(resolveAnchor(en, 'a word a word')).toEqual({ start: 2, end: 3 });
  expect(resolveAnchor(en, 'a wordy')).toBeNull();
  expect(resolveAnchor({ ...en, start: -1 }, 'a word')).toEqual({ start: 0, end: 1 });
});

it('splits overlaps with newer highlights winning independent of input ordering', () => {
  const old = highlight('old', 0, 6, 1);
  const newer = highlight('new', 2, 3, 2);
  const other = { ...highlight('other', 0, 9, 3), anchor: { ...anchor, ref: 'Genesis 2' } };
  expect(rangesForSegment([newer, old, other], anchor.ref, 0, 'he')).toEqual([
    { start: 0, end: 1, highlight: old }, { start: 2, end: 3, highlight: newer }, { start: 4, end: 6, highlight: old },
  ]);
  expect(rangesForSegment([old], anchor.ref, 1, 'he')).toEqual([]);
  expect(rangesForSegment([old], anchor.ref, 0, 'en')).toEqual([]);
});

it('handles ties, full coverage, disjoint ranges and invalid ranges', () => {
  const first = highlight('first', 1, 2, 1);
  const last = highlight('last', 0, 3, 1);
  const separate = highlight('separate', 5, 5, 2);
  expect(rangesForSegment([first, last, separate, highlight('invalid', -1, 8, 3)], anchor.ref, 0, 'he')).toEqual([
    { start: 0, end: 3, highlight: last }, { start: 5, end: 5, highlight: separate },
  ]);
});

describe('styledWords', () => {
  it('keeps run styles and separators, indexed like tokenizeSegment', () => {
    const html = 'Hel<b>lo</b>, <b>big</b> world';
    const { lead, words } = styledWords(html, 'en');
    expect(lead).toBe('');
    expect(words.map((w) => w.pieces.map((p) => p.text).join(''))).toEqual(tokenizeSegment(html, 'en').map((t) => t.text));
    expect(words[0].pieces).toEqual([{ text: 'Hel', style: 'normal' }, { text: 'lo', style: 'bold' }, { text: ',', style: 'normal' }]);
    expect(words[1]).toEqual({ index: 1, pieces: [{ text: 'big', style: 'bold' }], after: ' ' });
  });

  it('splits Hebrew at maqaf but keeps it in the rendered text', () => {
    const { words } = styledWords('עַל־פְּנֵי הַמָּיִם', 'he');
    expect(words.map((w) => w.pieces[0].text + w.after).join('')).toBe('עַל־פְּנֵי הַמָּיִם');
    expect(words).toHaveLength(3);
    expect(tokenizeSegment('עַל־פְּנֵי הַמָּיִם', 'he')).toHaveLength(3);
  });
});

describe('notes list helpers', () => {
  const at = (id: string, bookId: string, ref: string, createdAt: number, note?: string): Highlight => ({
    ...highlight(id, 0, 1, createdAt), bookId, note, anchor: { ...anchor, ref, segment: 4 },
  });

  it('targets the Tanakh chapter route, the book reader, or the parsha reader', () => {
    expect(tanakhTitleOf(tanakhHighlightBookId('I Samuel'))).toBe('I Samuel');
    expect(tanakhTitleOf('talmud')).toBeNull();
    expect(highlightTarget(at('a', tanakhHighlightBookId('I Samuel'), 'I Samuel 17', 1)))
      .toEqual({ pathname: '/tanakh/[book]/[chapter]', params: { book: 'I Samuel', chapter: '17', seg: '4', hl: 'a' } });
    expect(highlightTarget(at('b', 'talmud', 'Berakhot 2a', 1)))
      .toEqual({ pathname: '/learn/[bookId]', params: { bookId: 'talmud', at: 'Berakhot 2a', seg: '4', hl: 'b' } });
    expect(highlightTarget(at('c', 'parsha', 'Genesis 1:1-6:8', 1)).params)
      .toEqual({ bookId: 'parsha', at: 'Genesis 1:1-6:8', seg: '4', hl: 'c', ref: 'Genesis 1:1-6:8' });
  });

  it('groups by book, newest first', () => {
    const list = [at('a', 'x', 'r', 1), at('b', 'y', 'r', 3), at('c', 'x', 'r', 2)];
    expect(groupHighlights(list).map((g) => [g.bookId, g.items.map((h) => h.id)]))
      .toEqual([['y', ['b']], ['x', ['c', 'a']]]);
  });

  it('searches quote and note, ignoring case and vowels', () => {
    const h = at('a', 'x', 'r', 1, 'Light first');
    expect(matchesHighlight(h, '')).toBe(true);
    expect(matchesHighlight(h, 'LIGHT')).toBe(true);
    expect(matchesHighlight(h, 'בְּרֵאשִׁית')).toBe(true);
    expect(matchesHighlight(h, 'darkness')).toBe(false);
  });
});
