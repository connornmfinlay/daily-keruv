import { resolveService } from '../siddur';
import type { SiddurFlags } from '../siddurFlags';
import { basicRow, buildRows, withVariants } from '../siddurReader';
import { parseSegment, stripNikud, type Segment } from '../siddurText';
import {
  occasionOfLabel,
  splitVariants,
  unwrapVariantHtml,
  variantLines,
  yaalehAsPrayer,
} from '../siddurVariants';
import real from './fixtures/yaaleh.json';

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
    rainPhrase: 'moridHatal',
    rainRequest: 'tenBeracha',
    aseretYemeiTeshuva: false,
    aneinu: false,
    omerDay: null,
    isRestDay: false,
    roshChodesh: true,
    cholHamoed: false,
    ledavid: false,
    fastDay: null,
    motzaeiShabbat: false,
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
