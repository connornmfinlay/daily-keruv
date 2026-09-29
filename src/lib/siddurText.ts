// Siddur text: parse Sefaria segment markup into styled runs, plus display transforms.
// Markup spec: .work/research/sefaria.md → "Markup notes". Pure TypeScript, no React.

export type RunStyle = 'normal' | 'bold' | 'instruction' | 'heading';
export type Run = { text: string; style: RunStyle };
export type SegmentKind = 'heading' | 'instruction' | 'note' | 'text';
export type Segment = { kind: SegmentKind; runs: Run[]; footnotes: string[] };
export type NameMode = 'standard' | 'source';

/** `prayer`: a `<small>` that wraps prayer text (see `parseSegment`), so it does not style it. */
type Frame = { name: string; cls: string; prayer?: boolean; opener?: boolean; smallOpener?: boolean };

const VOID_TAGS = new Set(['br', 'hr', 'img', 'wbr']);
const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  nbsp: '\u00A0',
  thinsp: '\u2009',
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, body: string) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? m;
  });
}

/** Collapse ASCII whitespace (not NBSP) to single spaces and drop directional marks. */
const cleanText = (s: string) => s.replace(/[\u200E\u200F]/g, '').replace(/[ \t\r\n\f]+/g, ' ');

function styleOf(stack: Frame[], lang: 'he' | 'en'): RunStyle {
  if (stack.some((f) => f.name === 'big' || /^h[1-6]$/.test(f.name))) return 'heading';
  for (let i = stack.length - 1; i >= 0; i--) {
    const n = stack[i].name;
    if (n === 'b' || n === 'strong') return 'bold';
    if (n === 'small' && !stack[i].prayer) return 'instruction';
    if (lang === 'en' && (n === 'i' || n === 'em')) return 'instruction';
  }
  return 'normal';
}

const isFootnoteBody = (f: Frame) => f.name === 'i' && /\bfootnote\b/.test(f.cls);
const isFootnoteMarker = (f: Frame) => /\bfootnote-marker\b/.test(f.cls);

/** Text right after a bold opener that makes it a label ("בתשעה באב</b> אומרים:"), not prayer. */
const LABEL_AFTER_BOLD_RE = /^[^<]*<\/b>([^<:]{0,20}:)\s*(?:<|$)/i;

/**
 * Parse one Sefaria siddur segment into styled runs. A small tolerant tokenizer:
 * nested tags, stray closers and unclosed tags are all handled; unknown tags are
 * dropped but their text kept. Footnotes are moved out of the runs.
 *
 * Hebrew prayer text often starts with a bold opening word, and some sources (Edot HaMizrach's
 * Kaddish, Modim DeRabbanan, inserts) wrap the whole prayer in a `<small>`, often left open:
 * `<small><b>יִתְגַּדַּל</b> …`. So a bold word that starts a line (or follows a short label
 * ending in ":") marks the `<small>`s around and inside it as prayer text, and, when the opener
 * itself is small (`<b><small>לֹא</small></b><small> …`), the `<small>` right after it too. Small print opened later (e.g. "[אמן]") and plain small instructions stay muted.
 */
export function parseSegment(html: string, lang: 'he' | 'en'): Segment {
  const seg = parse(html, lang, lang === 'he');
  // A bold small label with no prayer after it (Edot Omer dates, `<b><small>ט"ז ניסן</small></b>`)
  // is not an opener: keep the source's small print.
  if (lang === 'he' && seg.runs.every((r) => r.style === 'bold' || !/\S/.test(r.text))) {
    return parse(html, lang, false);
  }
  return seg;
}

function parse(html: string, lang: 'he' | 'en', prayerRule: boolean): Segment {
  const stack: Frame[] = [];
  const pieces: Piece[] = [];
  const footnotes: string[] = [];
  let footnote: string | null = null;
  // No visible text yet on this line (segment start, after <br> or after a "…:" label).
  let lineStart = true;
  // A bold opener printed small (`<b><small>לֹא</small></b>`) just closed, no text since.
  let afterOpener = false;

  const closeFootnoteIfPopped = () => {
    if (footnote !== null && !stack.some(isFootnoteBody)) {
      const t = cleanText(decodeEntities(footnote)).trim();
      if (t) footnotes.push(t);
      footnote = null;
    }
  };

  const emitText = (raw: string) => {
    if (!raw) return;
    if (stack.some(isFootnoteMarker)) return;
    if (footnote !== null) {
      footnote += raw;
      return;
    }
    const text = cleanText(decodeEntities(raw));
    const style = styleOf(stack, lang);
    const small = style === 'normal' && stack.some((f) => f.name === 'small' && f.prayer);
    pieces.push(small ? { text, style, small } : { text, style });
    if (/\S/.test(text)) {
      afterOpener = false;
      lineStart = style === 'instruction' && /:\s*$/.test(text);
    }
  };

  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt < 0) {
      emitText(html.slice(i));
      break;
    }
    const gt = html.indexOf('>', lt + 1);
    const tag = gt < 0 ? null : /^<\s*(\/?)\s*([a-z][a-z0-9]*)\b([^>]*)>$/i.exec(html.slice(lt, gt + 1));
    if (!tag) {
      // Not a tag (e.g. a literal "<"): keep it as text.
      emitText(html.slice(i, lt + 1));
      i = lt + 1;
      continue;
    }
    emitText(html.slice(i, lt));
    i = gt + 1;
    const [, closing, rawName, attrs] = tag;
    const name = rawName.toLowerCase();
    if (closing) {
      const at = stack.map((f) => f.name).lastIndexOf(name);
      if (at >= 0) {
        afterOpener = !!stack[at].smallOpener;
        stack.length = at;
      }
      closeFootnoteIfPopped();
    } else if (name === 'br') {
      lineStart = true;
      afterOpener = false;
      if (footnote !== null) footnote += ' ';
      else if (!stack.some(isFootnoteMarker)) pieces.push({ text: '\n', style: styleOf(stack, lang) });
    } else if (!VOID_TAGS.has(name) && !/\/\s*$/.test(attrs)) {
      const cls = /\bclass\s*=\s*["']([^"']*)["']/i.exec(attrs)?.[1] ?? '';
      const frame: Frame = { name, cls };
      if (prayerRule && footnote === null) {
        if ((name === 'b' || name === 'strong') && lineStart && !LABEL_AFTER_BOLD_RE.test(html.slice(i))) {
          frame.opener = true;
          for (const f of stack) if (f.name === 'small') f.prayer = true;
        } else if (name === 'small') {
          const opener = stack.find((f) => f.opener);
          if (opener) opener.smallOpener = true;
          frame.prayer = afterOpener || !!opener;
        }
      }
      afterOpener = false;
      if (footnote === null && isFootnoteBody(frame)) footnote = '';
      stack.push(frame);
    }
  }
  stack.length = 0;
  closeFootnoteIfPopped();

  const runs = joinRuns(markInlineInstructions(pieces));
  const kind = classify(runs);
  if (lang === 'he' && kind === 'note') {
    const quiet = quietLine(runs);
    if (quiet) return { kind: 'text', runs: quiet, footnotes };
  }
  return { kind, runs, footnotes };
}

/** A parsed piece; `small`: prayer text inside a `<small>` the prayer rule treated as prayer. */
type Piece = Run & { small?: boolean };

/** A repetition count the source leaves unmarked after a line: "(ב' פעמים)", "שתי פעמים". */
const REPEAT_RE = new RegExp(`\\(?(?:[בג]['\u05F3]|שתי|שני|שלש|שלוש)\\s+פעמים\\)?`, 'g');
const HAS_NIKUD_RE = /[\u05B0-\u05BC\u05C1\u05C2\u05C7]/;
const INLINE_LINE_MAX_CHARS = 30;

/**
 * Inside small print treated as prayer text, the sources leave some instructions unmarked:
 * repetition counts and short unvocalised lines between vocalised prayer ("יש אומרים נוסח
 * קצרה"). Those go back to instruction style.
 */
function markInlineInstructions(pieces: Piece[]): Run[] {
  const out: Run[] = [];
  const visible = (i: number, step: number) => {
    for (let j = i + step; j >= 0 && j < pieces.length; j += step) if (pieces[j].text.trim() || pieces[j].text.includes('\n')) return pieces[j];
    return null;
  };
  pieces.forEach((p, i) => {
    if (!p.small) return out.push({ text: p.text, style: p.style });
    const before = visible(i, -1);
    const after = visible(i, 1);
    const trimmed = p.text.trim();
    const wholeLine =
      (!before || /\n\s*$/.test(before.text) || /^\s*\n/.test(p.text)) &&
      (!after || /^\s*\n/.test(after.text) || /\n\s*$/.test(p.text));
    if (wholeLine && !HAS_NIKUD_RE.test(trimmed) && /[\u05D0-\u05EA]/.test(trimmed) &&
      visibleLength(trimmed) <= INLINE_LINE_MAX_CHARS) {
      return out.push({ text: p.text, style: 'instruction' });
    }
    let last = 0;
    for (const m of p.text.matchAll(REPEAT_RE)) {
      if (m.index > last) out.push({ text: p.text.slice(last, m.index), style: p.style });
      out.push({ text: m[0], style: 'instruction' });
      last = m.index + m[0].length;
    }
    if (last < p.text.length) out.push({ text: p.text.slice(last), style: p.style });
  });
  return out;
}

/** Merge same-style pieces and collapse whitespace across piece boundaries. */
function joinRuns(pieces: Run[]): Run[] {
  const runs: Run[] = [];
  let atLineStart = true;
  for (const p of pieces) {
    let text = p.text;
    if (text === '\n') {
      // Drop spaces before a line break.
      for (let k = runs.length - 1; k >= 0; k--) {
        runs[k].text = runs[k].text.replace(/ +$/, '');
        if (runs[k].text) break;
      }
    } else if (atLineStart) {
      text = text.replace(/^ +/, '');
    }
    if (!text) continue;
    atLineStart = /[ \n]$/.test(text);
    const last = runs[runs.length - 1];
    if (last && last.style === p.style) last.text += text;
    else runs.push({ text, style: p.style });
  }
  for (let k = runs.length - 1; k >= 0; k--) {
    runs[k].text = runs[k].text.replace(/[ \n]+$/, '');
    if (runs[k].text) break;
  }
  return runs.filter((r) => r.text.length > 0);
}

function classify(runs: Run[]): SegmentKind {
  const visible = runs.filter((r) => /\S/.test(r.text));
  if (visible.length === 0) return 'text';
  if (visible.every((r) => r.style === 'heading')) return 'heading';
  if (visible.every((r) => r.style === 'instruction')) return 'note';
  return 'text';
}

/**
 * Longest short label ("בלחש:") allowed before a quietly said line (see `quietLine`). Also, in
 * the basic instructions mode, instruction runs inside prayer text up to this many visible
 * characters are labels that say when a phrase applies ("בקיץ:", "On Chanukah:") and stay.
 */
export const LABEL_MAX_CHARS = 40;

// --- Basic instructions mode ----------------------------------------------

/** Tidy the gaps left where runs were removed: "( x)" → "(x)", "()" → "". */
function tidyRuns(pieces: Run[]): Run[] {
  const runs: Run[] = [];
  for (const p of pieces) {
    const last = runs[runs.length - 1];
    if (last && last.style === p.style) last.text += p.text;
    else runs.push({ ...p });
  }
  const text = runs.map((r) => r.text).join('\u0000');
  const tidy = text
    .replace(/\(\s*\)/g, '')
    .replace(/\( +/g, '(')
    .replace(/ +\)/g, ')')
    .replace(/ {2,}/g, ' ');
  const parts = tidy.split('\u0000');
  const out = runs.map((r, i) => ({ ...r, text: parts[i] ?? '' })).filter((r) => r.text.length > 0);
  if (out.length) {
    out[0].text = out[0].text.replace(/^\s+/, '');
    out[out.length - 1].text = out[out.length - 1].text.replace(/\s+$/, '');
  }
  return out.filter((r) => r.text.length > 0);
}

/**
 * A segment without the source's commentary, for the basic instructions mode: notes and
 * instructions go (null), headings stay, and prayer text loses its footnotes and any long
 * instruction run that starts a line (short labels and small print mid-line stay). Null when
 * nothing visible is left.
 */
export function withoutCommentary(seg: Segment): Segment | null {
  if (seg.kind === 'note' || seg.kind === 'instruction') return null;
  if (seg.kind === 'heading') return { ...seg, footnotes: [] };
  // Commentary starts on a line of its own; small print inside a line is part of the prayer.
  const kept = seg.runs.filter((r, i) => {
    if (r.style !== 'instruction' || visibleLength(r.text.trim()) <= LABEL_MAX_CHARS) return true;
    const lineStart = i === 0 || r.text.startsWith('\n') || seg.runs[i - 1].text.endsWith('\n');
    return !lineStart;
  });
  const runs = tidyRuns(kept);
  if (!runs.some((r) => /\S/.test(r.text))) return null;
  return { kind: 'text', runs, footnotes: [] };
}

/** Prayer text the source printed small (a note-styled segment), shown as ordinary text. */
export function asPrayerText(seg: Segment): Segment {
  return {
    kind: 'text',
    runs: seg.runs.map((r) => (r.style === 'instruction' ? { ...r, style: 'normal' } : r)),
    footnotes: [],
  };
}

// --- Hebrew marks ----------------------------------------------------------

const CANTILLATION_RE = /[\u0591-\u05AF]/g;
// Points and te'amim U+0591–U+05C7, except maqaf U+05BE and sof pasuq U+05C3.
// Paseq U+05C0 is in the range too. U+034F (CGJ) sometimes sits between marks.
const NIKUD_RE = /[\u0591-\u05BD\u05BF-\u05C2\u05C4-\u05C7\u034F]/g;
const MARK = '\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u034F';
const MARK_RE = new RegExp(`[${MARK}]`, 'g');
const HAS_MARK_RE = new RegExp(`[${MARK}]`);

/** Remove te'amim (cantillation, U+0591–U+05AF), keeping vowels. */
export function stripCantillation(text: string): string {
  return text.replace(CANTILLATION_RE, '');
}

/** Remove vowels and te'amim, keeping letters, maqaf and sof pasuq. */
export function stripNikud(text: string): string {
  return text.replace(NIKUD_RE, '').replace(/ {2,}/g, ' ');
}

/** Length as displayed: combining Hebrew marks do not count. */
export function visibleLength(text: string): number {
  return text.replace(MARK_RE, '').length;
}

// --- Lines said quietly --------------------------------------------------------

/** A Hebrew word matched with any nikud/te'amim between its letters. */
const looseWord = (w: string) => [...w].map((c) => `${c}[${MARK}]*`).join('');

/**
 * Prayer lines the sources print small because they are said quietly, not because they are
 * instructions: Baruch Shem after Shema Yisrael, optionally after a short label ("בלחש:").
 */
const QUIET_LINE_RE = new RegExp(
  `^([^:]{0,${LABEL_MAX_CHARS}}:\\s*)?(${['ברוך', 'שם', 'כבוד', 'מלכותו', 'לעולם', 'ועד']
    .map(looseWord)
    .join('[\\s,]+')}[:.\u05C3]?)$`,
);

/** Runs for a small-print segment that is a quietly said prayer line; else null. */
function quietLine(runs: Run[]): Run[] | null {
  const m = QUIET_LINE_RE.exec(runs.map((r) => r.text).join('').trim());
  if (!m) return null;
  return [
    ...(m[1] ? [{ text: `${m[1].trimEnd()} `, style: 'instruction' as const }] : []),
    { text: m[2], style: 'normal' as const },
  ];
}

// --- Divine Name -------------------------------------------------------------

// A Hebrew word: letters and marks. Maqaf, sof pasuq and paseq separate words.
const HEB_WORD_RE = new RegExp(`[\u05D0-\u05EA${MARK}]+`, 'g');
const LETTER_RE = /[\u05D0-\u05EA]/;
const NAME_LETTERS = /^([ובכלמשה]{0,3})(יהוה|יוהוווהו|יאהדונהי)$/;
const TEAMIM_METEG_RE = /[\u0591-\u05AF\u05BD]/g;
// Standard pointings, with or without a vocalised yod. Compared in NFC with
// te'amim and meteg removed, since sources order the marks differently.
const STANDARD_NAMES = new Set(
  ['יְהֹוָה', 'יְהוָה', 'יֱהֹוִה', 'יֱהוִה', 'יְהֹוִה', 'יְהוִה', 'יהֹוָה', 'יהוָה', 'יהֹוִה', 'יהוִה'].map((n) =>
    n.normalize('NFC'),
  ),
);
const STANDARD_NAME = 'יְהֹוָה';
const STANDARD_NAME_AFTER_PREFIX = 'יהֹוָה'; // as in לַיהֹוָה
// A prefix ending in hiriq, patach or qamats takes the yod's sheva.
const PREFIX_TAKES_SHEVA = /[\u05B4\u05B7\u05B8][\u0591-\u05AF\u05BC\u05BD]*$/;

/**
 * In `standard` mode, replace Kabbalistic vocalisations of the Name (e.g. יֹהֵוָהֵ,
 * יַהַוַהַ, יֵהֵוֵהֵ, יוהוווהו) with יְהֹוָה. Standard and unpointed spellings are left
 * alone. `source` returns the text unchanged.
 */
export function normalizeDivineName(text: string, mode: NameMode): string {
  if (mode === 'source') return text;
  return text.replace(HEB_WORD_RE, (word) => {
    const m = NAME_LETTERS.exec(word.replace(MARK_RE, ''));
    if (!m) return word;
    // Split the word at the letter where the Name starts.
    let letters = 0;
    let cut = 0;
    while (cut < word.length && letters <= m[1].length) {
      if (LETTER_RE.test(word[cut])) letters++;
      if (letters <= m[1].length) cut++;
    }
    const prefix = word.slice(0, cut);
    const name = word.slice(cut);
    if (m[2] === 'יהוה') {
      if (!HAS_MARK_RE.test(name)) return word; // unpointed
      if (STANDARD_NAMES.has(name.replace(TEAMIM_METEG_RE, '').normalize('NFC'))) return word;
    }
    return prefix + (prefix && PREFIX_TAKES_SHEVA.test(prefix) ? STANDARD_NAME_AFTER_PREFIX : STANDARD_NAME);
  });
}

// --- Phrase lines -------------------------------------------------------------

// Clause ends: punctuation (plus closing brackets/quotes) followed by a space.
// Marked with a separator and split on it (no lookbehind needed).
const SEP = '\u0000';
const HARD_BREAK_RE = /([:.;\u05C3][)\]"'\u201D\u2019]*)\s+/g;
const SOFT_BREAK_RE = /(,[)\]"'\u201D\u2019]*)\s+/g;
const splitAt = (text: string, re: RegExp) => text.replace(re, `$1${SEP}`).split(SEP);

function wrapWords(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && visibleLength(next) > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Split text into short phrase lines for the Koren-style layout: always break at
 * newlines and at `:` `.` `;` `׃`; break at `,` when the clause is too long to fit;
 * then wrap by length at word boundaries (never mid-word). Length ignores nikud.
 */
export function toPhraseLines(text: string, { maxChars = 42 }: { maxChars?: number } = {}): string[] {
  const lines: string[] = [];
  for (const clause of text.split(/\n/).flatMap((l) => splitAt(l, HARD_BREAK_RE))) {
    let line = '';
    for (const piece of splitAt(clause, SOFT_BREAK_RE).map((p) => p.trim()).filter(Boolean)) {
      const next = line ? `${line} ${piece}` : piece;
      if (visibleLength(next) <= maxChars) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      const wrapped = wrapWords(piece, maxChars);
      line = wrapped.pop() ?? '';
      lines.push(...wrapped);
    }
    if (line) lines.push(line);
  }
  return lines;
}
