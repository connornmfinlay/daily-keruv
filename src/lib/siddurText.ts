// Siddur text: parse Sefaria segment markup into styled runs, plus display transforms.
// Markup spec: .work/research/sefaria.md → "Markup notes". Pure TypeScript, no React.

export type RunStyle = 'normal' | 'bold' | 'instruction' | 'heading';
export type Run = { text: string; style: RunStyle };
export type SegmentKind = 'heading' | 'instruction' | 'note' | 'text';
export type Segment = { kind: SegmentKind; runs: Run[]; footnotes: string[] };
export type NameMode = 'standard' | 'source';

type Frame = { name: string; cls: string };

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
    if (n === 'small') return 'instruction';
    if (lang === 'en' && (n === 'i' || n === 'em')) return 'instruction';
  }
  return 'normal';
}

const isFootnoteBody = (f: Frame) => f.name === 'i' && /\bfootnote\b/.test(f.cls);
const isFootnoteMarker = (f: Frame) => /\bfootnote-marker\b/.test(f.cls);

/**
 * Parse one Sefaria siddur segment into styled runs. A small tolerant tokenizer:
 * nested tags, stray closers and unclosed tags are all handled; unknown tags are
 * dropped but their text kept. Footnotes are moved out of the runs.
 */
export function parseSegment(html: string, lang: 'he' | 'en'): Segment {
  const stack: Frame[] = [];
  const pieces: Run[] = [];
  const footnotes: string[] = [];
  let footnote: string | null = null;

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
    pieces.push({ text: cleanText(decodeEntities(raw)), style: styleOf(stack, lang) });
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
      if (at >= 0) stack.length = at;
      closeFootnoteIfPopped();
    } else if (name === 'br') {
      if (footnote !== null) footnote += ' ';
      else if (!stack.some(isFootnoteMarker)) pieces.push({ text: '\n', style: styleOf(stack, lang) });
    } else if (!VOID_TAGS.has(name) && !/\/\s*$/.test(attrs)) {
      const cls = /\bclass\s*=\s*["']([^"']*)["']/i.exec(attrs)?.[1] ?? '';
      const frame = { name, cls };
      if (footnote === null && isFootnoteBody(frame)) footnote = '';
      stack.push(frame);
    }
  }
  stack.length = 0;
  closeFootnoteIfPopped();

  const runs = joinRuns(pieces);
  return { kind: classify(runs), runs, footnotes };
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
