// Siddur reader: turns a section's stored Sefaria text into display rows for today.
// Pure TypeScript, no React.
import notesJson from '@/content/siddur/amidahNotes.json';
import refuahJson from '@/content/siddur/refuahInsert.json';

import type { RefuahNames } from './refuah';
import type { RowAction } from './siddurActions';
import type { Condition, Nusach, ResolvedSection, ServiceId, SiddurSectionId } from './siddur';
import { evalCondition, normaliseHe } from './siddur';
import type { Service, SiddurFlags } from './siddurFlags';
import { asPrayerText, normalizeDivineName, parseSegment, stripNikud, withoutCommentary, type Segment } from './siddurText';
import {
  enVariantLines,
  hasVariants,
  unwrapVariantHtml,
  variantLines,
  yaalehAsPrayer,
  type VariantLine,
  type YaalehOccasion,
} from './siddurVariants';

/** The service whose calendar flags apply to a siddur service. */
export function flagsService(id: ServiceId): Service {
  switch (id) {
    case 'mincha':
    case 'maariv':
    case 'birkatHamazon':
      return id;
    case 'havdalah':
    case 'birkatHalevana':
    case 'chanukahLights':
    case 'kriatShemaAlHamita':
      return 'maariv';
    case 'boreiNefashot':
    case 'meeinShalosh':
      return 'birkatHamazon';
    default:
      return 'shacharit';
  }
}

/**
 * The everyday weekday routine (Tachanun, Monday/Thursday), as opposed to a special day.
 * LeDavid counts as routine: it is a seven-week seasonal custom, and marking it "special" every
 * day from Elul to Hoshana Rabba would dilute the marker. Rosh Chodesh and Chol HaMoed are special.
 */
const ROUTINE_KEYS = new Set(['tachanun', 'lamenatzeach', 'weekdays', 'ledavid', 'any']);

/**
 * True when `c` holds today because of a special day (Rosh Chodesh, Hallel, the Ten Days of
 * Repentance, the Omer…), not just the ordinary weekday routine.
 */
export function specialToday(c: Condition | undefined, flags: SiddurFlags, weekday: number): boolean {
  if (!c || !evalCondition(c, flags, weekday)) return false;
  const keys = Object.keys(c) as (keyof Condition)[];
  if (keys.some((k) => !ROUTINE_KEYS.has(k) && c[k] !== undefined && c[k] !== false)) return true;
  return !!c.any?.some((a) => specialToday(a, flags, weekday));
}

/** Passages of the Amidah said only during the chazan's repetition. */
export type RepetitionKind = 'kedushah' | 'modim' | 'birkatKohanim';

export type SiddurRow = {
  key: string;
  /** 1-based segment number within the section. */
  index: number;
  he: Segment | null;
  en: Segment | null;
  /** A conditional insert that applies today. */
  insert: boolean;
  /** i18n key for the insert's marker label (default "Added today"). */
  insertLabel?: string;
  /** A bundled instruction (e.g. when to bow in the Amidah), not part of the source text. */
  note?: boolean;
  /** Part of a passage said only during the chazan's repetition (see `withRepetition`). */
  repetition?: RepetitionKind;
  /** The first row of that passage, which carries its label. */
  repetitionStart?: boolean;
  /** The last row of that passage, after which the silent Amidah goes on. */
  repetitionEnd?: boolean;
  /** The Hebrew split into Ya'aleh V'Yavo's occasion lines (see `withVariants`). */
  variants?: VariantLine[];
  /** The English split the same way, when its shape is known (for the English-only layout). */
  enVariants?: VariantLine[];
  /** Action triangles, in the order of their placeholders in `he` (see `withActionMarks`). */
  actions?: RowAction[];
};

export type RowOptions = { nikud: boolean; kabbalisticName: boolean };

/** Flattens Sefaria's (possibly nested) text arrays into segments. */
export function flattenText(a: unknown): string[] {
  if (Array.isArray(a)) return a.flatMap(flattenText);
  return typeof a === 'string' ? [a] : [];
}

function transformHe(seg: Segment, { nikud, kabbalisticName }: RowOptions): Segment {
  const fix = (s: string) => {
    const named = normalizeDivineName(s, kabbalisticName ? 'source' : 'standard');
    return nikud ? named : stripNikud(named);
  };
  return {
    ...seg,
    runs: seg.runs.map((r) => ({ ...r, text: fix(r.text) })),
    footnotes: seg.footnotes.map(fix),
  };
}

const hasText = (s: Segment | null) => !!s && s.runs.some((r) => r.text.trim() !== '');

/** Hebrew prayers with English instructions, each in a separate directional block. */
export function englishInstructionBlocks(row: SiddurRow): { lang: 'he' | 'en'; seg: Segment }[] {
  const { he, en } = row;
  const allInstruction = he && (he.kind === 'instruction' || he.kind === 'note' ||
    he.runs.filter((r) => r.text.trim()).every((r) => r.style === 'instruction'));
  if (row.note || allInstruction) {
    const lang = hasText(en) ? 'en' : 'he';
    const seg = row[lang];
    return seg ? [{ lang, seg: { ...seg, kind: 'instruction' } }] : [];
  }
  if (!he) return [];
  const leadingCount = (seg: Segment) => {
    const end = seg.runs.findIndex((r) => r.text.trim() && r.style !== 'instruction');
    return end < 0 ? seg.runs.length : end;
  };
  const count = leadingCount(he);
  if (!count) return [{ lang: 'he', seg: he }];
  const enCount = en ? leadingCount(en) : 0;
  const translated = !!en && enCount > 0;
  const instructionRuns = translated ? en.runs.slice(0, enCount) : he.runs.slice(0, count);
  // Metsudah opens a parenthesis in the instruction and closes it after the translation.
  const rawText = instructionRuns.map((r) => r.text).join('').trim();
  const text = translated ? rawText.replace(/^\(\s*/, '') : rawText;
  return [
    { lang: translated ? 'en' : 'he', seg: { kind: 'instruction', runs: [{ text, style: 'instruction' }], footnotes: [] } },
    { lang: 'he', seg: { ...he, runs: he.runs.slice(count) } },
  ];
}

/** Today's rows for a section: inserts that do not apply are dropped, those that do are marked. */
export function buildRows(
  text: { he: unknown; en: unknown },
  resolved: ResolvedSection,
  opts: RowOptions,
): SiddurRow[] {
  const he = flattenText(text.he);
  const { hebrewOnly, enSegments } = resolved.section;
  const en = hebrewOnly ? [] : flattenText(text.en).slice(0, enSegments);
  const variants = hasVariants(resolved.section.id);
  const rows: SiddurRow[] = [];
  for (let i = 0; i < Math.max(he.length, en.length); i++) {
    const n = i + 1;
    const heHtml = he[i] ?? '';
    if (resolved.segmentFilter && !resolved.segmentFilter(n, heHtml)) continue;
    const heParsed = heHtml ? parseSegment(variants ? unwrapVariantHtml(heHtml) : heHtml, 'he') : null;
    const heSeg = heParsed ? transformHe(heParsed, opts) : null;
    const enSeg = en[i] ? parseSegment(en[i], 'en') : null;
    if (!hasText(heSeg) && !hasText(enSeg)) continue;
    rows.push({
      key: `${resolved.section.id}-${n}`,
      index: n,
      he: hasText(heSeg) ? heSeg : null,
      en: hasText(enSeg) ? enSeg : null,
      insert: resolved.isInsert?.(n, heHtml) ?? false,
    });
  }
  return variants ? yaalehAsPrayer(rows) : rows;
}

/**
 * Modim DeRabbanan (its heading, the note on when it is said, and its text "אלהי כל בשר"): not
 * the note on Birkat Kohanim after it ("לאחר שענו מודים דרבנן").
 */
function isModimDerabbanan(he: string): boolean {
  if (he.includes('הכהנים')) return false;
  return ['אלהי כל בשר', 'שליח צבור למודים', 'כשהחזן אומר מודים', 'מודים דרבנן'].some((m) => he.includes(m));
}

/** Sections that are wholly the repetition's (Ashkenaz). */
const REPETITION_SECTIONS: Partial<Record<SiddurSectionId, RepetitionKind>> = {
  amidahKedushah: 'kedushah',
  amidahBirkatKohanim: 'birkatKohanim',
};

/** Inline passages (Edot, and both Rosh Chodesh Musafs): from the row that opens one up to the row that ends it. */
const REPETITION_SPANS: {
  kind: RepetitionKind;
  opens: (he: string, sectionId: SiddurSectionId) => boolean;
  ends: (he: string) => boolean;
}[] = [
  // The heading "קדושה" (Edot Mincha adds the note "בחזרת הש"ץ אומרים"), the Ashkenaz Musaf note
  // "בחזרת הש"ץ אומרים כאן קדושה" (on weekdays the same note ends Divine Might, before the Kedushah
  // section), or the Edot Musaf's Keter, up to "אתה קדוש".
  {
    kind: 'kedushah',
    opens: (he, id) =>
      he === 'קדושה' ||
      he.startsWith('קדושה בחזרת') ||
      he.startsWith('כתר יתנו') ||
      (id === 'musafRoshChodesh' && he.startsWith('בחזרת הש"ץ אומרים כאן קדושה')),
    ends: (he) => he.startsWith('אתה קדוש'),
  },
  { kind: 'birkatKohanim', opens: (he) => he.replace(/:$/, '') === 'ברכת כהנים', ends: (he) => he.startsWith('שים שלום') },
];

/** Sections that hold an Amidah said aloud again by the chazan. */
const hasRepetition = (id: SiddurSectionId) => id.startsWith('amidah') || id === 'musafRoshChodesh';

/**
 * Marks the passages said only during the chazan's repetition so they stand apart from the
 * silent Amidah (weekday and Rosh Chodesh Musaf): Kedushah, Modim DeRabbanan and Birkat Kohanim.
 * Apply after `basicRow`, so the label sits on a row that is shown.
 */
export function withRepetition(rows: SiddurRow[], sectionId: SiddurSectionId): SiddurRow[] {
  if (!hasRepetition(sectionId)) return rows;
  const whole = REPETITION_SECTIONS[sectionId];
  let span: RepetitionKind | undefined;
  const kinds = rows.map((row): RepetitionKind | undefined => {
    if (whole) return whole;
    if (!row.he) return span;
    const he = normaliseHe(plainText(row.he));
    if (span && REPETITION_SPANS.some((x) => x.kind === span && x.ends(he))) span = undefined;
    span = REPETITION_SPANS.find((x) => x.opens(he, sectionId))?.kind ?? span;
    return span ?? (isModimDerabbanan(he) ? 'modim' : undefined);
  });
  return rows.map((row, i) => {
    const kind = kinds[i];
    if (!kind) return row;
    const out: SiddurRow = { ...row, repetition: kind };
    if (kinds[i - 1] !== kind) out.repetitionStart = true;
    if (kinds[i + 1] !== kind) out.repetitionEnd = true;
    return out;
  });
}

/**
 * Rows whose Hebrew holds Ya'aleh V'Yavo's occasion lines get them as `variants`, today's
 * occasion (null: none known, all alike) highlighted, and their English as `enVariants`. Apply after `basicRow`.
 */
export function withVariants(
  rows: SiddurRow[],
  sectionId: string,
  today: YaalehOccasion | null,
): SiddurRow[] {
  if (!hasVariants(sectionId)) return rows;
  // Edot prints each occasion as its own segment, so today's is looked for across the section.
  const lines = (row: SiddurRow, named?: boolean) => (row.note ? null : variantLines(row.he, today, named));
  const named = rows.some((row) => lines(row)?.some((l) => l.state === 'today'));
  return rows.map((row) => {
    const variants = lines(row, named);
    if (!variants) return row;
    const enVariants = enVariantLines(variants, row.en);
    return enVariants ? { ...row, variants, enVariants } : { ...row, variants };
  });
}

const plainText = (seg: Segment) => seg.runs.map((r) => r.text).join('').trim();

/** English that is only a bracketed direction, e.g. "[In Summer]" or "(Rosh Hodesh … say)". */
const bracketedOnly = (seg: Segment) => /^[[(][^\])]*[\])]$/.test(plainText(seg));

/** Mostly printed as instructions (small / italic): a note, or small-print text. */
function mostlyInstruction(seg: Segment): boolean {
  if (seg.kind === 'note' || seg.kind === 'instruction') return true;
  if (seg.kind === 'heading') return false;
  const count = (runs: Segment['runs']) => runs.reduce((n, r) => n + r.text.replace(/\s/g, '').length, 0);
  return count(seg.runs.filter((r) => r.style === 'instruction')) * 2 > count(seg.runs);
}

/** English prayer text: not a note, heading, bracketed direction or mostly-italic commentary. */
const isEnglishPrayer = (seg: Segment | null): seg is Segment =>
  !!seg && seg.kind === 'text' && !bracketedOnly(seg) && !mostlyInstruction(seg);

/**
 * A row for the basic instructions mode: the source's notes, instructions, footnotes and long
 * commentary runs are hidden; prayer text, headings, today's inserts and the bundled notes stay.
 * Hebrew printed mostly small still counts as prayer text (whole) when its English is prayer
 * text, or when it is today's insert with no English. Null when nothing is left to show.
 */
export function basicRow(row: SiddurRow): SiddurRow | null {
  if (row.note) return row;
  let he: Segment | null = null;
  if (row.he && mostlyInstruction(row.he)) {
    if (isEnglishPrayer(row.en) || (row.insert && !row.en)) he = asPrayerText(row.he);
  } else if (row.he) {
    he = withoutCommentary(row.he);
  }
  let en: Segment | null = null;
  if (row.en?.kind === 'heading') en = withoutCommentary(row.en);
  else if (isEnglishPrayer(row.en)) en = withoutCommentary(row.en);
  if (!he && !en) return null;
  return { ...row, he, en };
}

/** "X 5" or "X 5-7" → the node "X" and the 1-based range; null for a node ref. */
export function segmentRange(ref: string): { node: string; from: number; to: number } | null {
  const m = /^(.*) (\d+)(?:-(\d+))?$/.exec(ref);
  if (!m) return null;
  const from = Number(m[2]);
  return { node: m[1], from, to: m[3] ? Number(m[3]) : from };
}

export type AmidahNote = {
  id: string;
  nusach: Nusach | 'both';
  /** Shown before the first segment (of `sections`) whose `amidahMatchText` contains this. */
  beforeHe: string;
  en: string;
  he: string;
  source: string;
  /** The sections searched; by default the service's Amidah sections. */
  sections?: SiddurSectionId[];
  /** Only in the basic instructions mode, where it stands in for the source's hidden instruction. */
  basicOnly?: boolean;
};

export const AMIDAH_NOTES = notesJson as AmidahNote[];

const AMIDAH_SERVICES = new Set<ServiceId>(['shacharit', 'mincha', 'maariv']);

/** Hebrew reduced to bare letters for matching: no markup, marks, punctuation or (asides). */
export function amidahMatchText(he: string): string {
  return normaliseHe(normalizeDivineName(he, 'standard'))
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^א-ת ]/g, ' ')
    .replace(/ +/g, ' ')
    .trim();
}

const instruction = (text: string, source: string): Segment => ({
  kind: 'instruction',
  runs: [{ text, style: 'instruction' }],
  footnotes: [source],
});

const inSection = (n: AmidahNote, id: SiddurSectionId) =>
  n.sections ? n.sections.includes(id) : id.startsWith('amidah');

/** The row without a leading "בלחש:" label run (the app's Baruch Shem cue replaces it). */
function withoutQuietLabel(row: SiddurRow): SiddurRow {
  const runs = row.he?.runs;
  if (!row.he || !runs?.length || runs[0].style !== 'instruction') return row;
  if (!/^\s*בלחש\s*:\s*$/.test(runs[0].text.replace(/[\u0591-\u05C7]/g, ''))) return row;
  return { ...row, he: { ...row.he, runs: runs.slice(1) } };
}

/**
 * Adds the bundled bowing and stepping notes to a weekday service: each note goes before the
 * first matching segment of its sections (the Amidah by default), once per service. The
 * `basicOnly` notes (Shema, Tachanun) are added only when `basic` is set.
 */
export function withAmidahNotes(
  sections: { id: SiddurSectionId; rows: SiddurRow[] }[],
  nusach: Nusach,
  service: ServiceId,
  { basic = false, notes = AMIDAH_NOTES }: { basic?: boolean; notes?: AmidahNote[] } = {},
): SiddurRow[][] {
  if (!AMIDAH_SERVICES.has(service)) return sections.map((s) => s.rows);
  const pending = notes.filter(
    (n) => (n.nusach === 'both' || n.nusach === nusach) && (basic || !n.basicOnly),
  );
  return sections.map(({ id, rows }) => {
    if (!pending.some((n) => inSection(n, id))) return rows;
    const out: SiddurRow[] = [];
    for (let row of rows) {
      const text = row.he && !row.note ? amidahMatchText(row.he.runs.map((r) => r.text).join('')) : '';
      for (const n of text ? pending.filter((p) => inSection(p, id) && text.includes(p.beforeHe)) : []) {
        pending.splice(pending.indexOf(n), 1);
        out.push({
          key: `${id}-note-${n.id}`,
          index: row.index,
          he: instruction(n.he, n.source),
          en: instruction(n.en, n.source),
          insert: false,
          note: true,
        });
        // The cue says "quietly", so the source's own "בלחש:" label would read twice.
        if (n.id === 'baruchShem') row = withoutQuietLabel(row);
      }
      out.push(row);
    }
    return out;
  });
}

/** A link to the refuah names screen, shown in the Healing blessing. */
export type RefuahLinkRow = { key: string; refuahLink: 'add' | 'edit' };
export type ReaderRow = SiddurRow | RefuahLinkRow;

type RefuahText = { he: string; en: string };
const REFUAH_LABEL = 'refuah.marker';
const REFUAH_INSERT = refuahJson as { source: string } & Record<Nusach, RefuahText>;

/** Hebrew without marks (maqaf → space), with each kept character's index in the original. */
function heMatchMap(s: string): { text: string; at: number[] } {
  let text = '';
  const at: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== '־' && /[֑-ׇ‎‏]/.test(c)) continue;
    text += c === '־' ? ' ' : c;
    at.push(i);
  }
  at.push(s.length);
  return { text, at };
}

const joined = (seg: Segment) => seg.runs.map((r) => r.text).join('');
const plain = (text: string, footnotes: string[] = []): Segment => ({
  kind: 'text',
  runs: [{ text, style: 'normal' }],
  footnotes,
});

/** Splits a segment's runs at a character offset of its joined text. */
function splitSegment(seg: Segment, offset: number): [Segment, Segment] {
  const a: Segment['runs'] = [];
  const b: Segment['runs'] = [];
  let pos = 0;
  for (const r of seg.runs) {
    const cut = Math.max(0, Math.min(r.text.length, offset - pos));
    if (cut > 0) a.push({ ...r, text: r.text.slice(0, cut) });
    if (cut < r.text.length) b.push({ ...r, text: r.text.slice(cut) });
    pos += r.text.length;
  }
  if (a.length) a[a.length - 1] = { ...a[a.length - 1], text: a[a.length - 1].text.trimEnd() };
  if (b.length) b[0] = { ...b[0], text: b[0].text.trimStart() };
  return [
    { ...seg, runs: a },
    { ...seg, runs: b, footnotes: [] },
  ];
}

/** The source's placeholder: לַחוֹלֶה (פלוני/פלונית) בֶּן/בַּת (פלונית). */
const PLACEHOLDER_HE = /לחולה\s*\(\s*פלוני\s*\/\s*פלונית\s*\)\s*בן\s*\/\s*בת\s*\(\s*פלונית\s*\)/;
const PLACEHOLDER_EN =
  /for the ailing\s*\(\s*name\s*\)\s*son\s*\/\s*daughter of\s*\(\s*mother['’]s name\s*\)/i;
/** Where the Healing blessing's closing starts, when the source prints no insert. */
const SPLIT_HE = /(^|\s)כי אל (?:מלך )?רופא/;
const SPLIT_EN = /\s(?:for, G|because You are)/;

/**
 * Fills the user's names into the Healing blessing of a weekday Amidah. Where the source has
 * the placeholder (Ashkenaz Shacharit, Minchah) it is replaced; elsewhere (Ashkenaz Maariv,
 * Edot) the blessing is split before its closing and the bundled request goes between.
 * Without names, only an "add names" link is added.
 */
export function withRefuahNames(
  sections: { id: SiddurSectionId; rows: SiddurRow[] }[],
  nusach: Nusach,
  service: ServiceId,
  names: RefuahNames | null,
  nikud: boolean,
): ReaderRow[][] {
  if (!AMIDAH_SERVICES.has(service)) return sections.map((s) => s.rows);
  const he = names && (nikud ? names.he : stripNikud(names.he));
  let done = false;
  return sections.map(({ id, rows }) => {
    if (done || !id.startsWith('amidah')) return rows;
    const out: ReaderRow[] = [];
    for (const row of rows) {
      if (done || !row.he) {
        out.push(row);
        continue;
      }
      const heText = joined(row.he);
      const map = heMatchMap(heText);
      const add: RefuahLinkRow = { key: `${row.key}-refuah-add`, refuahLink: 'add' };
      const edit: RefuahLinkRow = { key: `${row.key}-refuah-edit`, refuahLink: 'edit' };
      const ph = PLACEHOLDER_HE.exec(map.text);
      if (ph) {
        done = true;
        if (!names || !he) {
          // Under the source's instruction, before the request itself.
          out.push(add, row);
          continue;
        }
        const from = map.at[ph.index];
        const to = map.at[ph.index + ph[0].length];
        out.push(
          {
            ...row,
            he: plain(heText.slice(0, from) + he + heText.slice(to), row.he.footnotes),
            en: row.en && plain(joined(row.en).replace(PLACEHOLDER_EN, names.en), row.en.footnotes),
            insert: true,
            insertLabel: REFUAH_LABEL,
          },
          edit,
        );
        continue;
      }
      const split = SPLIT_HE.exec(map.text);
      if (!split || !map.text.includes('רפאנו')) {
        out.push(row);
        continue;
      }
      done = true;
      if (!names || !he) {
        out.push(row, add);
        continue;
      }
      const [heA, heB] = splitSegment(row.he, map.at[split.index + split[1].length]);
      const enAt = row.en ? SPLIT_EN.exec(joined(row.en)) : null;
      const [enA, enB] = row.en && enAt ? splitSegment(row.en, enAt.index) : [row.en, null];
      const insert = REFUAH_INSERT[nusach];
      const insertHe = insert.he.replace('{names}', he);
      out.push(
        { ...row, he: heA, en: enA },
        {
          key: `${row.key}-refuah`,
          index: row.index,
          he: plain(nikud ? insertHe : stripNikud(insertHe), [REFUAH_INSERT.source]),
          en: row.en ? plain(insert.en.replace('{names}', names.en), [REFUAH_INSERT.source]) : null,
          insert: true,
          insertLabel: REFUAH_LABEL,
        },
        edit,
        { ...row, key: `${row.key}-rest`, he: heB, en: enB },
      );
    }
    return out;
  });
}
