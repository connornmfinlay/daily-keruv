import { parseSegment, stripCantillation, stripNikud } from './siddurText';

export type HighlightLanguage = 'he' | 'en';
export type HighlightColor = 'gold' | 'blue' | 'green';
export type Anchor = {
  ref: string;
  segment: number;
  lang: HighlightLanguage;
  start: number;
  end: number;
  quote: string;
};
export type Highlight = {
  id: string;
  anchor: Anchor;
  color: HighlightColor;
  note?: string;
  bookId: string;
  /** Unix milliseconds. */
  createdAt: number;
  updatedAt: number;
  shared: boolean;
  sharedId?: string;
};
export type WordToken = { index: number; text: string };
export type WordRange = { start: number; end: number };
export type HighlightSpan = WordRange & { highlight: Highlight };

/** Always tokenize source text, before applying any display preferences. */
export function tokenizeSegment(html: string, lang: HighlightLanguage): WordToken[] {
  const text = parseSegment(html, lang).runs.map((run) => run.text).join('');
  return text.split(lang === 'he' ? /[\s־]+/ : /\s+/).filter(Boolean)
    .map((word, index) => ({ index, text: word }));
}

/** Transform a token without changing its identity or the source word indexes. */
export function displayText(token: WordToken, nikud = true, cantillation = true): string {
  if (!nikud) return stripNikud(token.text);
  return cantillation ? token.text : stripCantillation(token.text);
}

// Vowels and te'amim, as in stripNikud, but keeping paseq (U+05C0) so it stays a word.
const QUOTE_MARK_RE = /[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4-\u05C7\u034F]/g;

/** Normalise a quote or word for anchor matching: no vowels or te'amim, paseq kept. */
export function normalizeQuote(text: string): string {
  return text.replace(QUOTE_MARK_RE, '').replace(/ {2,}/g, ' ');
}

export function resolveAnchor(anchor: Anchor, segmentHtml: string): WordRange | null {
  const words = tokenizeSegment(segmentHtml, anchor.lang).map((word) => normalizeQuote(word.text));
  const quote = normalizeQuote(anchor.quote).split(anchor.lang === 'he' ? /[\s־]+/ : /\s+/).filter(Boolean);
  if (!quote.length) return null;
  const matches = (start: number) => quote.every((word, offset) => words[start + offset] === word);
  if (Number.isInteger(anchor.start) && anchor.start >= 0 &&
      anchor.end === anchor.start + quote.length - 1 && matches(anchor.start)) {
    return { start: anchor.start, end: anchor.end };
  }
  // Repeated quotes prefer the original location above, then the first exact match.
  for (let start = 0; start <= words.length - quote.length; start++) {
    if (matches(start)) return { start, end: start + quote.length - 1 };
  }
  return null;
}

/**
 * Highlighted spans only, with inclusive indexes. Newer createdAt wins; ties use
 * the later input entry. Pass resolved anchors here after resolving changed text;
 * omit orphaned highlights. This function has no segment text to resolve against.
 */
export function rangesForSegment(
  highlights: readonly Highlight[], ref: string, segment: number, lang: HighlightLanguage,
): HighlightSpan[] {
  const matching = highlights.filter(({ anchor: a }) => a.ref === ref && a.segment === segment &&
    a.lang === lang && Number.isSafeInteger(a.start) && Number.isSafeInteger(a.end) &&
    a.start >= 0 && a.end >= a.start && a.end < Number.MAX_SAFE_INTEGER)
    .sort((a, b) => a.createdAt - b.createdAt);
  const boundaries = [...new Set(matching.flatMap(({ anchor }) => [anchor.start, anchor.end + 1]))]
    .sort((a, b) => a - b);
  const spans: HighlightSpan[] = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    const start = boundaries[i];
    const end = boundaries[i + 1] - 1;
    const winner = matching.filter(({ anchor }) => anchor.start <= start && anchor.end >= end).pop();
    if (!winner) continue;
    const previous = spans[spans.length - 1];
    if (previous?.highlight === winner && previous.end + 1 === start) previous.end = end;
    else spans.push({ start, end, highlight: winner });
  }
  return spans;
}
