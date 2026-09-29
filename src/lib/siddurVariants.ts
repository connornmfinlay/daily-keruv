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

/** Sections holding Ya'aleh V'Yavo: the Amidah's Temple Service (Retzeh) and Birkat HaMazon. */
const VARIANT_SECTIONS = new Set(['amidahTempleService', 'amidah', 'birkatHamazon']);

/** Whether a section's text is searched for Ya'aleh V'Yavo's occasion lines. */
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

/** Split runs after the first ":" of a non-label run: [through it, the rest]. */
function cutAfterColon(runs: Run[]): [Run[], Run[]] {
  for (let i = 0; i < runs.length; i++) {
    const at = runs[i].style === 'instruction' ? -1 : runs[i].text.indexOf(':');
    if (at >= 0) {
      const head = [...runs.slice(0, i), { ...runs[i], text: runs[i].text.slice(0, at + 1) }];
      const tail = [{ ...runs[i], text: runs[i].text.slice(at + 1) }, ...runs.slice(i + 1)];
      return [head, tail];
    }
  }
  return [runs, []];
}

/**
 * Splits prayer text at the source's occasion labels (small-print runs such as "לר"ח:") into lines:
 * the text before the first label, one line per occasion (its label removed, since the UI shows
 * its own), and, when several labels share one segment (Ashkenaz's Amidah), the text after the last
 * line's phrase (up to its ":"). Null when the segment has no occasion label.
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
  if (labels.length > 1) {
    const last = parts[parts.length - 1];
    const [line, rest] = cutAfterColon(last.runs);
    last.runs = line;
    parts.push({ occasion: null, runs: rest });
  }
  return parts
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
