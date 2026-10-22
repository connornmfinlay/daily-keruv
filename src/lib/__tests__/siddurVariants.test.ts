import { resolveService } from '../siddur';
import type { SiddurFlags } from '../siddurFlags';
import { basicRow, buildRows, withVariants } from '../siddurReader';
import { parseSegment, stripNikud, type Segment } from '../siddurText';
import {
  enVariantLines,
  hasVariants,
  occasionOfLabel,
  splitVariants,
  unwrapVariantHtml,
  variantLines,
  yaalehAsPrayer,
} from '../siddurVariants';
import meein from './fixtures/meeinShalosh.json';
import real from './fixtures/yaaleh.json';
import realEn from './fixtures/yaalehEn.json';

const he = (html: string) => parseSegment(html, 'he');
const text = (seg: Segment) => stripNikud(seg.runs.map((r) => r.text).join(''));
const summary = (seg: Segment | null, today: Parameters<typeof variantLines>[1] = null) =>
  variantLines(seg, today)?.map((l) => [l.occasion, l.state, text(l.seg)]);

describe('occasionOfLabel', () => {
  it('reads the labels of both sources', () => {
    expect(occasionOfLabel('לר"ח:')).toBe('roshChodesh');
    expect(occasionOfLabel('בראש חדש:')).toBe('roshChodesh');
    expect(occasionOfLabel('בחוה"מ פסח:')).toBe('pesach');
    expect(occasionOfLabel('בשבועות:')).toBe('shavuot');
    expect(occasionOfLabel('בחוה"מ סוכות:')).toBe('sukkot');
    expect(occasionOfLabel('לסכות:')).toBe('sukkot');
    expect(occasionOfLabel('לש"ע וש"ת:')).toBe('sheminiAtzeret');
    expect(occasionOfLabel('לר"ה:')).toBe('roshHashana');
    expect(occasionOfLabel('ילדים האוכלים ביו"כ:')).toBe('yomKippur');
  });

  it('ignores directions and prayer text', () => {
    expect(occasionOfLabel('בראש חודש ובחוה"מ פסח מדלגין:')).toBeNull();
    expect(occasionOfLabel('ביום טוב מוסיפים:')).toBeNull();
    expect(occasionOfLabel('רֹאשׁ הַחֹֽדֶשׁ הַזֶּה')).toBeNull();
  });
});

describe('splitVariants and variantLines', () => {
  it('splits the Ashkenaz Amidah line into its occasions, keeping the text around them', () => {
    const lines = summary(he(real.ashkenazTemple3));
    expect(lines?.map(([o, s]) => [o, s])).toEqual([
      [null, 'plain'],
      ['roshChodesh', 'plain'],
      ['pesach', 'plain'],
      ['sukkot', 'plain'],
      [null, 'plain'],
    ]);
    expect(lines?.[0][2]).toMatch(/^אלהינו ואלהי אבותינו .* ביום$/);
    expect(lines?.slice(1, 4).map((l) => l[2])).toEqual(['ראש החדש הזה:', 'חג המצות הזה:', 'חג הסכות הזה:']);
    expect(lines?.[4][2]).toMatch(/^זכרנו /);
    // Nothing of the prayer is lost: only the source's small labels are dropped.
    const all = lines!.map((l) => l[2]).join(' ').replace(/\s+/g, '');
    const source = text(he(real.ashkenazTemple3)).replace(/לר"ח:|לפסח:|לסכות:|\s+/g, '');
    expect(all).toBe(source);
  });

  it("highlights today's occasion and dims the others", () => {
    expect(summary(he(real.ashkenazTemple3), 'pesach')?.map(([o, s]) => [o, s])).toEqual([
      [null, 'plain'],
      ['roshChodesh', 'other'],
      ['pesach', 'today'],
      ['sukkot', 'other'],
      [null, 'plain'],
    ]);
    // An occasion none of the lines names: all alike.
    expect(summary(he(real.ashkenazTemple3), 'shavuot')?.every(([, s]) => s === 'plain')).toBe(true);
  });

  it('tags the Edot lines, each its own segment printed small', () => {
    const [, , rc, pesach, sukkot] = real.edotAmida34to39.map((h) => he(unwrapVariantHtml(h)));
    expect(summary(rc, 'roshChodesh')).toEqual([['roshChodesh', 'today', 'ראש חדש הזה,']]);
    // Judged alone, a line that is not today's shows plain (the reader judges the whole section).
    expect(summary(pesach, 'roshChodesh')).toEqual([
      ['pesach', 'plain', 'חג המצות הזה, ביום מקרא קדש הזה,'],
    ]);
    expect(summary(sukkot)).toEqual([['sukkot', 'plain', 'חג הסכות הזה, ביום מקרא קדש הזה,']]);
    // Unwrapped, the line is prayer text; only its label stays small print.
    expect(rc.kind).toBe('text');
    expect(splitVariants(he(real.edotAmida34to39[2]))).toBeNull();
  });

  it('keeps a nested Yom Tov addition in the Edot Birkat HaMazon line', () => {
    const seg = he(unwrapVariantHtml(real.edotBirkatHamazon29));
    expect(summary(seg, 'pesach')).toEqual([
      ['pesach', 'today', 'חג המצות הזה, ביום ביום טוב מוסיפים: טוב מקרא קדש הזה,'],
    ]);
  });

  it('tags the Ashkenaz Birkat HaMazon lines', () => {
    expect(summary(he(real.ashkenazBirkatHamazon38))).toEqual([['roshChodesh', 'plain', 'ראש החדש הזה']]);
    expect(summary(he(real.ashkenazBirkatHamazon44))).toEqual([['yomKippur', 'plain', 'הכפורים']]);
  });

  it('is null for other segments', () => {
    expect(splitVariants(he(real.edotAmida34to39[0]))).toBeNull();
    expect(splitVariants(he('<b>רְצֵה</b> יְהֹוָה'))).toBeNull();
    expect(splitVariants(null)).toBeNull();
  });
});

describe("Me'ein Shalosh (Al HaMichyah)", () => {
  it('splits the Ashkenaz festival lines, one per line break, keeping the text around them', () => {
    const seg = he(meein.ashkenaz5);
    const lines = summary(seg, 'sukkot');
    expect(lines?.map(([o, s]) => [o, s])).toEqual([
      [null, 'plain'],
      ['roshChodesh', 'other'],
      ['roshHashana', 'other'],
      [null, 'plain'],
      ['pesach', 'other'],
      ['shavuot', 'other'],
      ['sukkot', 'today'],
      ['sheminiAtzeret', 'other'],
      [null, 'plain'],
    ]);
    const t = lines!.map((l) => l[2]);
    // Shabbat is not a weekday occasion: its line stays in the text before, with the source's label.
    expect(t[0]).toMatch(/בשבת: ורצה והחליצנו ביום השבת הזה\.$/);
    expect(t.slice(1, 3)).toEqual(['וזכרנו לטובה ביום ראש החדש הזה.', 'וזכרנו לטובה ביום הזכרון הזה.']);
    expect(t[3]).toBe('ביום טוב ובחוה"מ: ושמחנו ביום');
    expect(t.slice(4, 8)).toEqual(['חג המצות הזה,', 'חג השבועות הזה,', 'חג הסכות הזה,', 'שמיני, חג עצרת הזה,']);
    expect(t[8]).toMatch(/^ביום \(טוב\) מקרא קדש הזה\.\nכי אתה/);
    // Nothing of the prayer is lost: only the occasion labels are dropped.
    const all = t.join('').replace(/\s+/g, '');
    const source = text(seg).replace(/בר"ח:|בר"ה:|בפסח:|בשבועות:|בסוכות:|בשמיני עצרת:|\s+/g, '');
    expect(all).toBe(source);
  });

  it('leaves the Edot lines (whole-line notes without a label) alone', () => {
    for (const k of ['edot7', 'edot8', 'edot10', 'edot13'] as const) {
      const html = meein[k];
      expect(unwrapVariantHtml(html)).toBe(html);
      expect(splitVariants(he(html))).toBeNull();
    }
  });

  it("is searched for occasion lines, today's highlighted", () => {
    expect(hasVariants('meeinShalosh')).toBe(true);
    const row = { key: 'meeinShalosh-5', index: 5, he: he(meein.ashkenaz5), en: null, insert: false };
    const [out] = withVariants([row], 'meeinShalosh', 'roshChodesh');
    expect(out.variants?.filter((v) => v.state === 'today').map((v) => v.occasion)).toEqual(['roshChodesh']);
    expect(out.enVariants).toBeUndefined();
  });
});

describe('enVariantLines', () => {
  const en = (html: string) => parseSegment(html, 'en');
  const plain = (seg: Segment) => seg.runs.map((r) => r.text).join('');
  const heLines = (html: string, today: Parameters<typeof variantLines>[1] = null) =>
    variantLines(he(unwrapVariantHtml(html)), today)!;

  it('splits the Ashkenaz Amidah names in order, with the text around them', () => {
    const lines = enVariantLines(heLines(real.ashkenazTemple3, 'pesach'), en(realEn.ashkenazTemple3));
    expect(lines?.map((l) => [l.occasion, l.state])).toEqual([
      [null, 'plain'],
      ['roshChodesh', 'other'],
      ['pesach', 'today'],
      ['sukkot', 'other'],
      [null, 'plain'],
    ]);
    const t = lines!.map((l) => plain(l.seg));
    expect(t[0]).toMatch(/^Our God and God of our fathers.*on this day of the:$/);
    expect(t.slice(1, 4)).toEqual(['Rosh Chodesh.', 'Festival of Matzos.', 'Festival of Sukkos.']);
    expect(t[4]).toMatch(/^Remember us Adonoy/);
  });

  it('gives one-occasion segments their line, as prayer text, without the source label', () => {
    const cases: [string, string, string][] = [
      [real.ashkenazBirkatHamazon38, realEn.ashkenazBirkatHamazon38, 'Rosh Chodesh'],
      ['<small>לְפֶסַח:</small> חַג הַמַּצּוֹת הַזֶּה', realEn.ashkenazBirkatHamazon39, 'the Festival of Matzos'],
      [real.edotAmida34to39[2], realEn.edotAmida36, 'the head of the month'],
      [real.edotBirkatHamazon29, realEn.edotBirkatHamazon29, 'the Holiday of Matzot - On this day of Holy Convocation,'],
    ];
    for (const [h, e, want] of cases) {
      const lines = enVariantLines(heLines(h), en(e));
      expect(lines).toHaveLength(1);
      expect(plain(lines![0].seg)).toBe(want);
      expect(lines![0].seg.kind).toBe('text');
      expect(lines![0].seg.runs.every((r) => r.style !== 'instruction')).toBe(true);
    }
  });

  it('keeps the state of the Hebrew line', () => {
    const lines = variantLines(he(real.ashkenazBirkatHamazon38), 'roshChodesh')!;
    expect(enVariantLines(lines, en(realEn.ashkenazBirkatHamazon38))?.[0].state).toBe('today');
  });

  it('is null without English or with an unknown shape', () => {
    const lines = heLines(real.ashkenazTemple3);
    expect(enVariantLines(lines, null)).toBeNull();
    expect(enVariantLines(heLines(real.ashkenazBirkatHamazon44), en(realEn.ashkenazBirkatHamazon40))).toBeNull();
    expect(enVariantLines(lines, en('Our God… on this day of: <i>Rosh Chodesh/Matzos</i>'))).toBeNull();
  });
});

describe("Ya'aleh V'Yavo printed small (Edot)", () => {
  it('reads the opening and closing as prayer text, leaving the heading a note', () => {
    const rows = real.edotAmida34to39.map((h) => ({ he: he(unwrapVariantHtml(h)) }));
    expect(rows.map((r) => r.he.kind)).toEqual(['note', 'note', 'text', 'text', 'text', 'note']);
    const fixed = yaalehAsPrayer(rows);
    expect(fixed.map((r) => r.he.kind)).toEqual(['note', 'text', 'text', 'text', 'text', 'text']);
    expect(fixed[1].he.runs.every((r) => r.style !== 'instruction')).toBe(true);
  });
});

describe("buildRows with Ya'aleh V'Yavo", () => {
  const flags: SiddurFlags = {
    yaalehVeyavo: true,
    yaalehOccasion: 'roshChodesh',
    alHanissim: null,
    hallel: 'partial',
    hallelBracha: false,
    tachanun: false,
    lamenatzeach: false,
    avinuMalkeinu: false,
    rainPhrase: 'moridHatal',
    rainRequest: 'tenBeracha',
    aseretYemeiTeshuva: false,
    aneinu: false,
    omerDay: null,
    isRestDay: false,
    roshChodesh: true,
    cholHamoed: false,
    ledavid: false,
    sukkot: false,
    fastDay: null,
    motzaeiShabbat: false,
    motzaeiYomTov: null,
    yomTovThisWeek: false,
  };
  const TUE = 2;
  const edotAmidah = resolveService('edot', 'shacharit', flags, TUE).find((r) => r.section.id === 'amidah')!;
  const text = { he: ['<b>רְצֵה</b>', ...real.edotAmida34to39], en: [] };
  const opts = { nikud: true, kabbalisticName: false };

  it("shows Edot's Ya'aleh V'Yavo as prayer lines, today's highlighted, in full and basic modes", () => {
    const full = withVariants(buildRows(text, edotAmidah, opts), 'amidah', 'roshChodesh');
    expect(full.map((r) => r.he?.kind)).toEqual(['text', 'note', 'text', 'text', 'text', 'text', 'text']);
    expect(full.map((r) => r.variants?.map((v) => `${v.occasion}:${v.state}`))).toEqual([
      undefined,
      undefined,
      undefined,
      ['roshChodesh:today'],
      ['pesach:other'],
      ['sukkot:other'],
      undefined,
    ]);
    const basic = buildRows(text, edotAmidah, opts)
      .map(basicRow)
      .filter((r) => r !== null);
    const lines = withVariants(basic, 'amidah', 'roshChodesh');
    expect(lines.map((r) => r.variants?.[0].occasion ?? null)).toEqual([
      null,
      null, // the heading "בראש חודש ובחול המועד אומרים:"
      null,
      'roshChodesh',
      'pesach',
      'sukkot',
      null,
    ]);
  });

  it('leaves sections without Ya\'aleh V\'Yavo alone', () => {
    const rows = buildRows(text, edotAmidah, opts);
    expect(withVariants(rows, 'hallel', 'roshChodesh')).toBe(rows);
  });
});
