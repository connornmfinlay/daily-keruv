import { parseSegment, stripCantillation, stripNikud, type Run } from './siddurText';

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
/** Who a note is shared with: the partner, all friends, or particular friends (ids). */
export type Audience = { partner: boolean; allFriends: boolean; friendIds: string[] };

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
  /** Who it is shared with while `shared`; missing on older notes (they are partner shares). */
  audience?: Audience;
  /** Only on notes others shared with me (painted read-only): who wrote it. */
  authorId?: string;
  authorName?: string | null;
  authorKind?: 'partner' | 'friend';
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

/** A word as rendered: its styled pieces and the separator text that follows it. */
export type StyledWord = { index: number; pieces: Run[]; after: string };

/**
 * Words with their run styles, indexed exactly like `tokenizeSegment`. A word split across
 * runs (e.g. partly bold) keeps one piece per run; separators (spaces, maqaf) are kept in
 * `after` so the rendered text reads as before. `lead` is any separator before the first word.
 */
export function styledWords(html: string, lang: HighlightLanguage): { lead: string; words: StyledWord[] } {
  const sep = lang === 'he' ? /([\s־]+)/ : /(\s+)/;
  const words: StyledWord[] = [];
  let lead = '';
  let open: StyledWord | null = null;
  for (const run of parseSegment(html, lang).runs) {
    run.text.split(sep).forEach((part, i) => {
      if (!part) return;
      if (i % 2 === 1) {
        if (words.length) words[words.length - 1].after += part;
        else lead += part;
        open = null;
        return;
      }
      if (!open) {
        open = { index: words.length, pieces: [], after: '' };
        words.push(open);
      }
      open.pieces.push({ text: part, style: run.style });
    });
  }
  return { lead, words };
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

const TANAKH_PREFIX = 'tanakh:';
const PARSHA_ID = 'parsha';

/** Highlight book id for a Tanakh chapter-reader book (e.g. "tanakh:Genesis"). */
export const tanakhHighlightBookId = (title: string) => `${TANAKH_PREFIX}${title}`;
/** The Tanakh book title of a highlight book id, or null for a Learn catalogue book. */
export const tanakhTitleOf = (bookId: string): string | null =>
  bookId.startsWith(TANAKH_PREFIX) ? bookId.slice(TANAKH_PREFIX.length) : null;

export type HighlightTarget =
  | { pathname: '/tanakh/[book]/[chapter]'; params: { book: string; chapter: string; seg: string; hl: string } }
  | { pathname: '/learn/[bookId]'; params: { bookId: string; at: string; seg: string; hl: string; ref?: string } };

/**
 * Where a highlight lives: the Tanakh chapter route, or the book reader at its unit.
 * `seg` and `hl` let the reader scroll to the segment and pulse the highlight.
 */
export function highlightTarget(h: Highlight): HighlightTarget {
  const title = tanakhTitleOf(h.bookId);
  const seg = String(h.anchor.segment);
  if (title !== null) {
    const chapter = h.anchor.ref.slice(h.anchor.ref.lastIndexOf(' ') + 1);
    return { pathname: '/tanakh/[book]/[chapter]', params: { book: title, chapter, seg, hl: h.id } };
  }
  const params = { bookId: h.bookId, at: h.anchor.ref, seg, hl: h.id };
  return { pathname: '/learn/[bookId]', params: h.bookId === PARSHA_ID ? { ...params, ref: h.anchor.ref } : params };
}

/** Highlights grouped by book, newest first inside each group and across groups. */
export function groupHighlights(highlights: readonly Highlight[]): { bookId: string; items: Highlight[] }[] {
  const sorted = [...highlights].sort((a, b) => b.createdAt - a.createdAt);
  const groups = new Map<string, Highlight[]>();
  for (const h of sorted) {
    const list = groups.get(h.bookId);
    if (list) list.push(h);
    else groups.set(h.bookId, [h]);
  }
  return [...groups].map(([bookId, items]) => ({ bookId, items }));
}

/** Case-insensitive search of the quote and note; Hebrew vowels are ignored. */
export function matchesHighlight(h: Highlight, query: string): boolean {
  const q = normalizeQuote(query.trim()).toLowerCase();
  if (!q) return true;
  return [h.anchor.quote, h.note ?? ''].some((s) => normalizeQuote(s).toLowerCase().includes(q));
}
