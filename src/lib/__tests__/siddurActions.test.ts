import fixture from './fixtures/siddur-action-marks.json';
import type { Nusach, ServiceId, SiddurSectionId } from '../siddur';
import { ACTION_MARKS, prayerWords, splitActionMarks, withActionMarks, withoutActionMarks } from '../siddurActions';
import type { ReaderRow, SiddurRow } from '../siddurReader';
import { parseSegment, stripNikud } from '../siddurText';

// Real segments (raw Sefaria HTML, 1-based index) of the stored siddur text, checked 2026-09-30:
// only the segments that hold an anchor, plus look-alikes (instructions, Kaddish, Kedushah deSidra).
type Fixture = Record<Nusach, Partial<Record<ServiceId, Partial<Record<SiddurSectionId, [number, string][]>>>>>;
const FIXTURE = fixture as unknown as Fixture;

function rowsFor(nusach: Nusach, service: ServiceId, nikud = true) {
  return Object.entries(FIXTURE[nusach][service] ?? {}).map(([id, segs]) => ({
    id: id as SiddurSectionId,
    rows: segs.map(([n, html]): SiddurRow => {
      const he = parseSegment(html, 'he');
      return {
        key: `${id}-${n}`,
        index: n,
        he: nikud ? he : { ...he, runs: he.runs.map((r) => ({ ...r, text: stripNikud(r.text) })) },
        en: null,
        insert: false,
      };
    }),
  }));
}

/** `id@row: next word` for every triangle, in row order. */
function placed(nusach: Nusach, service: ServiceId, nikud = true): string[] {
  const out: string[] = [];
  for (const rows of withActionMarks(rowsFor(nusach, service, nikud), nusach, service)) {
    for (const row of rows as SiddurRow[]) {
      if (!row.actions || !row.he) continue;
      const pieces = splitActionMarks(row.he.runs.map((r) => r.text).join(''));
      pieces.forEach((p, i) => {
        if (typeof p !== 'number') return;
        const next = pieces.slice(i + 1).find((x) => typeof x === 'string') as string;
        const word = stripNikud(withoutActionMarks(next)).trim().split(/[\s,:־]+/)[0];
        out.push(`${row.actions![p].id}@${row.key}: ${word}`);
      });
    }
  }
  return out;
}

const AVOT_A = (n: number, m: number) => [
  `avot-baruch@amidah-${n}: ברוך`,
  `avot-atah@amidah-${n}: אתה`,
  `avot-name@amidah-${n}: יהוה`,
  `magenAvraham-baruch@amidah-${m}: ברוך`,
  `magenAvraham-atah@amidah-${m}: אתה`,
  `magenAvraham-name@amidah-${m}: יהוה`,
];
const KEDUSHAH_A = [
  'kedushah-feet@amidahKedushah-2: נקדש',
  'kedushah-kadosh@amidahKedushah-4: קדוש',
  'kedushah-baruch@amidahKedushah-8: ברוך',
  'kedushah-yimloch@amidahKedushah-12: ימלך',
];
const MODIM_A = (closing: number, derabbanan: boolean) => [
  'modim-bow@amidahThanksgiving-2: מודים',
  'modim-name@amidahThanksgiving-2: יהוה',
  ...(derabbanan ? ['modim-bow@amidahThanksgiving-4: מודים'] : []),
  `hatovShimcha-baruch@amidahThanksgiving-${closing}: ברוך`,
  `hatovShimcha-atah@amidahThanksgiving-${closing}: אתה`,
  `hatovShimcha-name@amidahThanksgiving-${closing}: יהוה`,
];
const OSEH = (key: string) => [
  `osehShalom-left@${key}: עשה`,
  `osehShalom-right@${key}: הוא`,
  `osehShalom-forward@${key}: ועל`,
];
const AVOT_E = [
  'avot-baruch@amidah-3: ברוך',
  'avot-name@amidah-3: יהוה',
  'magenAvraham-baruch@amidah-3: ברוך',
  'magenAvraham-name@amidah-3: יהוה',
];
const KEDUSHAH_E = (n: number) => [
  `kedushah-feet@amidah-${n}: נקדישך`,
  `kedushah-kadosh@amidah-${n}: קדוש`,
  `kedushah-baruch@amidah-${n}: ברוך`,
  `kedushah-yimloch@amidah-${n}: ימלך`,
];
const MODIM_E = (modim: number, closing: number, derabbanan?: number) => [
  `modim-bow@amidah-${modim}: מודים`,
  `modim-name@amidah-${modim}: יהוה`,
  ...(derabbanan ? [`modim-bow@amidah-${derabbanan}: מודים`] : []),
  `hatovShimcha-baruch@amidah-${closing}: ברוך`,
  `hatovShimcha-name@amidah-${closing}: יהוה`,
];

describe('withActionMarks on the stored text', () => {
  it('marks the Ashkenaz Amidot, Kedushah and Modeh Ani at the right words', () => {
    expect(placed('ashkenaz', 'shacharit')).toEqual([
      'modehAni@modehAni-1: מודה',
      ...AVOT_A(3, 6),
      ...KEDUSHAH_A,
      ...MODIM_A(12, true),
      ...OSEH('amidahConcluding-3'),
    ]);
    expect(placed('ashkenaz', 'mincha')).toEqual([
      ...AVOT_A(4, 7),
      ...KEDUSHAH_A,
      ...MODIM_A(12, true),
      ...OSEH('amidahConcluding-3'),
    ]);
    expect(placed('ashkenaz', 'maariv')).toEqual([...AVOT_A(3, 6), ...MODIM_A(10, false), ...OSEH('amidahConcluding-3')]);
  });

  it('marks the Edot HaMizrach Amidot, Kedushah and Modeh Ani at the right words', () => {
    expect(placed('edot', 'shacharit')).toEqual([
      'modehAni@modehAni-4: מודה',
      ...AVOT_E,
      ...KEDUSHAH_E(9),
      // Modim deRabbanan (45) is printed as a collapsible note in this source: no triangle.
      ...MODIM_E(42, 50),
      ...OSEH('amidah-71'),
    ]);
    expect(placed('edot', 'mincha')).toEqual([
      ...AVOT_E,
      ...KEDUSHAH_E(8),
      ...MODIM_E(44, 50, 45),
      ...OSEH('amidah-71'),
    ]);
    // No Kedushah in Maariv: Kedushah deSidra (60) and Kaddish's Oseh Shalom (66, 70) stay unmarked.
    expect(placed('edot', 'maariv')).toEqual([...AVOT_E, ...MODIM_E(39, 44), ...OSEH('amidah-50')]);
  });

  it('finds the same words without nikud', () => {
    for (const n of ['ashkenaz', 'edot'] as Nusach[]) {
      for (const s of ['shacharit', 'mincha', 'maariv'] as ServiceId[]) {
        expect(placed(n, s, false)).toEqual(placed(n, s));
      }
    }
  });

  it('leaves instructions, other services and link rows alone', () => {
    const sections = rowsFor('ashkenaz', 'shacharit');
    const link: ReaderRow = { key: 'refuah', refuahLink: 'add' };
    const out = withActionMarks([...sections, { id: 'amidahHealing', rows: [link] }], 'ashkenaz', 'shacharit');
    const thanks = out[sections.findIndex((s) => s.id === 'amidahThanksgiving')] as SiddurRow[];
    // "כשאומר מודים כורע…" is the source's own instruction.
    expect(thanks[0].actions).toBeUndefined();
    expect(out[out.length - 1]).toEqual([link]);
    const other = withActionMarks(sections, 'ashkenaz', 'birkatHamazon');
    expect(other.flat().some((r) => 'actions' in r)).toBe(false);
  });

  it('keeps the action text and source with each triangle', () => {
    const [rows] = withActionMarks(rowsFor('ashkenaz', 'shacharit').slice(0, 1), 'ashkenaz', 'shacharit');
    const row = rows[0] as SiddurRow;
    expect(row.actions).toEqual([
      expect.objectContaining({ id: 'modehAni', source: expect.stringContaining('Kitzur Shulchan Aruch 1:2') }),
    ]);
    expect(row.actions![0].action.en).toMatch(/wake/);
  });
});

describe('action marks content', () => {
  it('gives every mark bilingual action text and a source, and a valid word', () => {
    for (const m of ACTION_MARKS) {
      expect(m.action.en.trim()).not.toBe('');
      expect(m.action.he.trim()).not.toBe('');
      expect(m.source.trim()).not.toBe('');
      expect(m.anchorHe).toMatch(/^[\u05D0-\u05EA ]+$/);
      expect(m.at ?? 0).toBeLessThan(m.anchorHe.split(' ').length);
    }
  });
});

describe('splitActionMarks and prayerWords', () => {
  it('splits placeholders out of the text', () => {
    expect(splitActionMarks('\uE000ברוך \uE001אתה')).toEqual([0, 'ברוך ', 1, 'אתה']);
    expect(splitActionMarks('ברוך')).toEqual(['ברוך']);
    expect(withoutActionMarks('\uE000ברוך')).toBe('ברוך');
  });

  it('skips headings and (asides) and reads the Name in its standard spelling', () => {
    const words = prayerWords({
      kind: 'text',
      runs: [
        { text: 'כותרת ', style: 'heading' },
        { text: 'עֹשֶׂה (בעשי"ת הַשָּׁלוֹם) שָׁלוֹם יֹהֵוָהֵ', style: 'normal' },
      ],
      footnotes: [],
    });
    expect(words.map((w) => w.token)).toEqual(['עשה', 'שלום', 'יהוה']);
    expect(words[0].start).toBe(6);
  });
});
