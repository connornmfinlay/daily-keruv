// Ya'aleh V'Yavo's occasion lines ("this Rosh Chodesh", "this Festival of Matzot"…): find them in
// the stored Hebrew, tag each with its occasion and mark today's. Pure TypeScript, no React.
import type { YaalehOccasion } from './siddurFlags';
import { asPrayerText, LABEL_MAX_CHARS, stripNikud, visibleLength, type Run, type Segment } from './siddurText';

export type { YaalehOccasion };

/** How a line shows: today's (highlighted), another day's (dimmed), or all alike (no day known). */
export type VariantState = 'today' | 'other' | 'plain';

/** A piece of a segment: an occasion line (without the source's label) or the text around it. */
export type VariantLine = { occasion: YaalehOccasion | null; seg: Segment; state: VariantState };

const OCCASION_PATTERNS: [YaalehOccasion, RegExp][] = [
  ['roshHashana', /ר"ה|ראש השנה/],
  ['yomKippur', /יו"כ|כפור/],
  ['sheminiAtzeret', /ש"ע|שמיני/],
  ['roshChodesh', /ר"ח|ראש ה?חו?דש/],
  ['pesach', /פסח/],
  ['shavuot', /שבועות/],
  ['sukkot', /סו?כות/],
];

/** A direction rather than a label: "…אומרים:", "…מדלגין:", "…מוסיפים:". */
const DIRECTION_RE = /אומר|מדלג|מוסיפ/;

/**
 * Sections holding occasion lines: Ya'aleh V'Yavo in the Amidah's Temple Service (Retzeh) and in
 * Birkat HaMazon, and Al HaMichyah's festival lines in Me'ein Shalosh.
 */
const VARIANT_SECTIONS = new Set(['amidahTempleService', 'amidah', 'birkatHamazon', 'meeinShalosh']);

/** Whether a section's text is searched for occasion lines. */
export const hasVariants = (sectionId: string) => VARIANT_SECTIONS.has(sectionId);

/**
 * The occasion a source label names, e.g. "לר"ח:", "בחוה"מ פסח:", "לש"ע וש"ת:". A label is short
 * and ends with a colon; anything else (prayer text, "ביום טוב מוסיפים:") is null.
 */
export function occasionOfLabel(label: string): YaalehOccasion | null {
  const t = stripNikud(label).replace(/[״”]/g, '"').replace(/\s+/g, ' ').trim();
  if (!t.endsWith(':') || visibleLength(t) > LABEL_MAX_CHARS || DIRECTION_RE.test(t)) return null;
  return OCCASION_PATTERNS.find(([, re]) => re.test(t))?.[0] ?? null;
}

/**
 * Edot HaMizrach prints each occasion line entirely small, label included:
 * `<small><small>בראש חדש:</small> ראש חדש הזה,</small>`. Drop the outer `<small>` so that only
 * the label stays small print and the line reads as prayer text. Other HTML is returned as is.
 */
export function unwrapVariantHtml(html: string): string {
  const m = /^\s*<small>\s*<small>([^<]*)<\/small>([\s\S]*)<\/small>\s*$/.exec(html);
  if (!m || !occasionOfLabel(m[1])) return html;
  return `<small>${m[1]}</small>${m[2]}`;
}

const segOf = (runs: Run[]): Segment => ({ kind: 'text', runs, footnotes: [] });
const hasText = (runs: Run[]) => runs.some((r) => /\S/.test(r.text));

function trimRuns(runs: Run[]): Run[] {
  const out = runs.map((r) => ({ ...r }));
  while (out.length && !/\S/.test(out[0].text)) out.shift();
  while (out.length && !/\S/.test(out[out.length - 1].text)) out.pop();
  if (out.length) {
    out[0].text = out[0].text.replace(/^\s+/, '');
    out[out.length - 1].text = out[out.length - 1].text.replace(/\s+$/, '');
  }
  return out;
}

/**
 * Split runs at the first `ch` of a non-label run: [up to it, the rest]. A ":" stays with the
 * head; a line break is dropped. Null when there is none.
 */
function cutAt(runs: Run[], ch: ':' | '\n'): [Run[], Run[]] | null {
  for (let i = 0; i < runs.length; i++) {
    const at = runs[i].style === 'instruction' ? -1 : runs[i].text.indexOf(ch);
    if (at >= 0) {
      const end = ch === ':' ? at + 1 : at;
      const head = [...runs.slice(0, i), { ...runs[i], text: runs[i].text.slice(0, end) }];
      const tail = [{ ...runs[i], text: runs[i].text.slice(at + 1) }, ...runs.slice(i + 1)];
      return [head, tail];
    }
  }
  return null;
}

/**
 * Splits prayer text at the source's occasion labels (small-print runs such as "לר"ח:") into lines:
 * the text before the first label, one line per occasion (its label removed, since the UI shows
 * its own), and the text between and after them. Where the source breaks lines (Ashkenaz's Al
 * HaMichyah), an occasion line ends at its line break; where several labels share one unbroken
 * segment (Ashkenaz's Amidah), the last line ends at its ":". Null when the segment has no label.
 */
export function splitVariants(seg: Segment | null): Omit<VariantLine, 'state'>[] | null {
  if (!seg || seg.kind !== 'text') return null;
  const labels = seg.runs.filter((r) => r.style === 'instruction' && occasionOfLabel(r.text));
  if (!labels.length) return null;
  const parts: { occasion: YaalehOccasion | null; runs: Run[] }[] = [{ occasion: null, runs: [] }];
  for (const r of seg.runs) {
    const occasion = r.style === 'instruction' ? occasionOfLabel(r.text) : null;
    if (occasion) parts.push({ occasion, runs: [] });
    else parts[parts.length - 1].runs.push(r);
  }
  const lines: typeof parts = [];
  for (const p of parts) {
    const cut = p.occasion ? cutAt(trimRuns(p.runs), '\n') : null;
    lines.push(cut ? { occasion: p.occasion, runs: cut[0] } : p);
    if (cut) lines.push({ occasion: null, runs: cut[1] });
  }
  const last = lines[lines.length - 1];
  const cut = labels.length > 1 && last.occasion ? cutAt(last.runs, ':') : null;
  if (cut) {
    last.runs = cut[0];
    lines.push({ occasion: null, runs: cut[1] });
  }
  return lines
    .map((p) => ({ occasion: p.occasion, runs: trimRuns(p.runs) }))
    .filter((p) => hasText(p.runs))
    .map((p) => ({ occasion: p.occasion, seg: segOf(p.runs) }));
}

/**
 * Today's state for a line: today's occasion is highlighted and the others dimmed; with no
 * occasion today, or none of the lines (`named`: any line in the section) naming it, all show alike.
 */
export function variantState(
  occasion: YaalehOccasion | null,
  today: YaalehOccasion | null,
  named: boolean,
): VariantState {
  if (!today || !named || occasion === null) return 'plain';
  return occasion === today ? 'today' : 'other';
}

/**
 * A segment's lines with today's state. `named`: whether any line in the section names today
 * (Edot prints each occasion as its own segment); by default judged on this segment alone.
 */
export function variantLines(
  seg: Segment | null,
  today: YaalehOccasion | null,
  named?: boolean,
): VariantLine[] | null {
  const parts = splitVariants(seg);
  if (!parts) return null;
  named ??= parts.some((p) => p.occasion !== null && p.occasion === today);
  return parts.map((p) => ({ ...p, state: variantState(p.occasion, today, named) }));
}

/** The English source's own label before a line, e.g. "(on Rosh Hodesh) ". */
const EN_LABEL_RE = /^\s*\(on [^)]*\)\s*/i;

/** English as prayer text: the source italicises the day's name, which is not an instruction. */
const asPrayerRuns = (runs: Run[]): Run[] =>
  trimRuns(runs.map((r) => (r.style === 'instruction' ? { ...r, style: 'normal' as const } : r)));

/**
 * The English of a row whose Hebrew has occasion lines, split the same way, with the same
 * occasions and states. Two shapes are known: one occasion per segment (Birkat HaMazon, Edot's
 * Amidah), its "(on …)" label dropped; and the names side by side in one italic run, "Rosh
 * Chodesh/Festival of Matzos/Festival of Sukkos" (Ashkenaz's Amidah), one per Hebrew line in order.
 * Null otherwise (the English then shows as it is).
 */
export function enVariantLines(heLines: VariantLine[], en: Segment | null): VariantLine[] | null {
  if (!en || !hasText(en.runs)) return null;
  const occasions = heLines.filter((l) => l.occasion);
  if (heLines.length === 1 && occasions.length === 1) {
    const runs = en.runs.map((r, i) => (i === 0 ? { ...r, text: r.text.replace(EN_LABEL_RE, '') } : r));
    const line = asPrayerRuns(runs);
    return hasText(line) ? [{ ...heLines[0], seg: segOf(line) }] : null;
  }
  if (occasions.length < 2) return null;
  const at = en.runs.findIndex(
    (r) => r.style === 'instruction' && r.text.split('/').length === occasions.length,
  );
  if (at < 0) return null;
  const names = en.runs[at].text.split('/');
  const rest = en.runs.slice(at + 1).map((r) => ({ ...r }));
  // The punctuation after the names ends each line: "Rosh Chodesh." rather than ". Remember us".
  const punct = rest.length ? (/^[.,;:]/.exec(rest[0].text)?.[0] ?? '') : '';
  if (punct) rest[0].text = rest[0].text.slice(1);
  const out: VariantLine[] = [];
  const before = trimRuns(en.runs.slice(0, at));
  if (hasText(before)) out.push({ occasion: null, seg: segOf(before), state: 'plain' });
  occasions.forEach((l, i) => {
    const text = names[i].trim() + punct;
    out.push({ ...l, seg: segOf([{ text, style: 'normal' }]) });
  });
  const after = trimRuns(rest);
  if (hasText(after)) out.push({ occasion: null, seg: segOf(after), state: 'plain' });
  return out;
}

/** Nikud-free Hebrew text of a segment, for matching. */
const plainHe = (seg: Segment | null) =>
  seg ? stripNikud(seg.runs.map((r) => r.text).join('')).replace(/\s+/g, ' ').trim() : '';

/** The opening of Ya'aleh V'Yavo, "אלהינו ואלהי אבותינו, יעלה ויבא". */
const isYaalehOpening = (seg: Segment | null) =>
  /^אלהינו ואלהי אבותינו[,.]? יעלה/.test(plainHe(seg).replace(/[־]/g, ' '));

/**
 * Ya'aleh V'Yavo printed small in its own segments (Edot HaMizrach): the opening, the occasion
 * lines and the closing ("לרחם בו עלינו…") read as prayer text rather than collapsed notes.
 * Applies to a run of rows: an opening row, then occasion rows, then the row that closes it.
 */
export function yaalehAsPrayer<T extends { he: Segment | null }>(rows: T[]): T[] {
  const out = [...rows];
  for (let i = 0; i < out.length; i++) {
    if (!isYaalehOpening(out[i].he)) continue;
    let j = i + 1;
    while (j < out.length && splitVariants(out[j].he)?.some((p) => p.occasion)) j++;
    if (j === i + 1) continue;
    const fix = (k: number) => {
      const he = out[k].he;
      if (he && he.kind === 'note') out[k] = { ...out[k], he: asPrayerText(he) };
    };
    fix(i);
    if (j < out.length && /^(לרחם בו|זכרנו)/.test(plainHe(out[j].he))) fix(j);
    i = j;
  }
  return out;
}
