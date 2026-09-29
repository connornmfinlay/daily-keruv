import {
  normalizeDivineName,
  parseSegment,
  stripCantillation,
  stripNikud,
  toPhraseLines,
  visibleLength,
  type Segment,
} from '../siddurText';
import ashkenaz from './fixtures/sefaria-sample-ashkenaz.json';
import edot from './fixtures/sefaria-sample-edot.json';

type Sample = { versions: { language: string; text: string[] }[] };
const texts = (s: Sample, lang: 'he' | 'en') => s.versions.find((v) => v.language === lang)!.text;

const ashHe = texts(ashkenaz, 'he');
const ashEn = texts(ashkenaz, 'en');
const edotHe = texts(edot, 'he');
const edotEn = texts(edot, 'en');

// Sources order combining marks differently from typed literals; compare in NFC.
const nfc = (s: string) => s.normalize('NFC');
const plain = (seg: Segment) => seg.runs.map((r) => r.text).join('');
const CANTILLATION = /[֑-֯]/;
const POINTS = /[֑-ֽֿ-ׂׄ-ׇ]/;
const TAG = /<|>/;

describe('parseSegment', () => {
  it('detects an inline he instruction and the bold opening word', () => {
    const seg = parseSegment(ashHe[1], 'he');
    expect(seg.kind).toBe('text');
    expect(seg.runs[0]).toEqual({ text: 'בעשי"ת:', style: 'instruction' });
    expect(seg.runs[1].style).toBe('normal');
    expect(seg.runs[1].text.startsWith(' זָכְרֵֽנוּ')).toBe(true);

    const first = parseSegment(ashHe[0], 'he');
    expect(nfc(first.runs[0].text)).toBe(nfc('בָּרוּךְ'));
    expect(first.runs[0].style).toBe('bold');
    expect(plain(first)).not.toMatch(TAG);
  });

  it('removes a footnote with nested <i> cleanly and captures its text', () => {
    const seg = parseSegment(ashEn[0], 'en');
    expect(plain(seg).startsWith('Blessed are You, Adonoy,')).toBe(true);
    expect(plain(seg)).not.toMatch(/Shemoneh|eighteen|<|>/);
    expect(seg.footnotes).toEqual([
      'The first blessing of Shemoneh Esrei contains eighteen expressions of praise which parallel the Eighteen Benedictions.',
    ]);
    expect(seg.runs.every((r) => r.style === 'normal')).toBe(true);
  });

  it('treats en <i> as an instruction and captures a trailing footnote', () => {
    const seg = parseSegment(ashEn[1], 'en');
    expect(seg.runs[0]).toEqual({ text: '(During the Ten Days of Penitence add:', style: 'instruction' });
    expect(plain(seg).endsWith('Living God.)')).toBe(true);
    expect(seg.footnotes).toHaveLength(1);
    expect(seg.footnotes[0]).toMatch(/^We ask God for life/);
  });

  it('handles <em> like <i> in both languages (Ashkenaz Daat brachot, Tefilat HaDerech)', () => {
    const he = '<small><em>על היין מברך:</em></small><br>בָּרוּךְ';
    expect(parseSegment(he, 'he')).toEqual(parseSegment(he.replace(/em>/g, 'i>'), 'he'));
    expect(parseSegment(he, 'he').runs[0]).toEqual({ text: 'על היין מברך:', style: 'instruction' });
    const en = 'Blessed <em>(on wine)</em> are You';
    expect(parseSegment(en, 'en')).toEqual(parseSegment(en.replace(/em>/g, 'i>'), 'en'));
    expect(parseSegment(en, 'en').runs.find((r) => r.text.includes('wine'))!.style).toBe('instruction');
  });

  it('handles nested <small><small> and strips all markup', () => {
    const seg = parseSegment(edotHe[1], 'he');
    expect(seg.kind).toBe('text');
    const instr = seg.runs.filter((r) => r.style === 'instruction').map((r) => r.text).join('');
    expect(instr).toContain('בעשרת ימי תשובה אומרים:');
    expect(instr).toContain('הַמֶּלֶךְ הַקָּדוֹשׁ:');
    expect(plain(seg)).not.toMatch(TAG);
  });

  it('keeps <b> inside <small> bold, so the chazan Kedushah is not a note', () => {
    const seg = parseSegment(edotHe[0], 'he');
    expect(seg.kind).toBe('text');
    expect(nfc(seg.runs[0].text)).toBe(nfc('נַקְדִּישָׁךְ וְנַעֲרִיצָךְ'));
    expect(seg.runs[0].style).toBe('bold');
    expect(seg.runs.some((r) => r.style === 'instruction')).toBe(true);
    expect(plain(seg).endsWith(' ')).toBe(false);
  });

  it('classifies a whole-segment instruction as a note', () => {
    const seg = parseSegment('<small>אומרים  <small>כאן</small> בלחש:</small>', 'he');
    expect(seg.kind).toBe('note');
    expect(plain(seg)).toBe('אומרים כאן בלחש:');
    expect(parseSegment('<i>(Stand here.)</i>', 'en').kind).toBe('note');
  });

  it('classifies an Edot <big><b> heading', () => {
    const seg = parseSegment('<big><b>עֲמִידָה</b></big>', 'he');
    expect(seg).toEqual({ kind: 'heading', runs: [{ text: 'עֲמִידָה', style: 'heading' }], footnotes: [] });
  });

  it('unescapes entities and collapses spaces', () => {
    const seg = parseSegment(edotEn[1], 'en');
    expect(plain(seg)).toContain('You are Holy, & Your Name is holy, & Your holy ones');
    expect(plain(seg)).not.toContain('&amp;');
    expect(parseSegment('a &quot;b&quot; &#39;c&#39; &#x41;&#66; &lt;i&gt;', 'en').runs[0].text).toBe(
      'a "b" \'c\' AB <i>',
    );
    expect(parseSegment('x&nbsp;y', 'en').runs[0].text).toBe('x y');
    expect(parseSegment('‏אָמֵן  ‏ וְאָמֵן', 'he').runs[0].text).toBe('אָמֵן וְאָמֵן');
  });

  it('turns <br> into a newline and drops unknown tags but keeps their text', () => {
    const seg = parseSegment('one <br/> two<br>three <span class="x">four</span>', 'en');
    expect(plain(seg)).toBe('one\ntwo\nthree four');
  });

  it('tolerates stray and unclosed tags', () => {
    expect(plain(parseSegment('a</b> b <b>c', 'en'))).toBe('a b c');
    expect(plain(parseSegment('1 < 2', 'en'))).toBe('1 < 2');
  });
});

describe('normalizeDivineName', () => {
  it('normalises Kabbalistic vocalisations in standard mode', () => {
    const src = plain(parseSegment(edotHe[1], 'he'));
    expect(src).toContain('יֹהֵוָהֵ');
    const out = normalizeDivineName(src, 'standard');
    expect(out).not.toContain('יֹהֵוָהֵ');
    expect(nfc(out)).toContain(nfc('בָּרוּךְ אַתָּה יְהֹוָה, הָאֵל'));
    for (const k of ['יַהַוַהַ', 'יֵהֵוֵהֵ', 'יוהוווהו']) {
      expect(nfc(normalizeDivineName(`בָּרוּךְ אַתָּה ${k} אֱלֹהֵינוּ`, 'standard'))).toBe(
        nfc('בָּרוּךְ אַתָּה יְהֹוָה אֱלֹהֵינוּ'),
      );
    }
    expect(nfc(normalizeDivineName('לַיַהַוַהַ', 'standard'))).toBe(nfc('לַיהֹוָה'));
    expect(nfc(normalizeDivineName('בַּיֹהֵוָהֵ', 'standard'))).toBe(nfc('בַּיהֹוָה'));
    expect(nfc(normalizeDivineName('וִיֹהֵוָהֵ', 'standard'))).toBe(nfc('וִיהֹוָה'));
  });

  it('leaves standard spellings (including te’amim and prefixes) untouched', () => {
    const std = 'יְהֹוָה יְהוָה לַיהֹוָה אֲדֹנָי יֱהֹוִה כְּבוֹד־יְהֹוָ֖ה יהוה יְהוּדָה';
    expect(normalizeDivineName(std, 'standard')).toBe(std);
    expect(normalizeDivineName(edotHe[0], 'standard')).toBe(edotHe[0]);
  });

  it('returns the input unchanged in source mode', () => {
    expect(normalizeDivineName(edotHe[1], 'source')).toBe(edotHe[1]);
  });
});

describe('stripCantillation / stripNikud', () => {
  const kedushah = plain(parseSegment(edotHe[0], 'he'));

  it('removes te’amim but keeps vowels', () => {
    expect(kedushah).toMatch(CANTILLATION);
    const out = stripCantillation(kedushah);
    expect(out).not.toMatch(CANTILLATION);
    expect(out).toContain('קָדוֹשׁ');
    expect(stripCantillation('יְהֹוָ֣ה')).toBe('יְהֹוָה');
  });

  it('removes vowels and te’amim, keeping letters, maqaf and sof pasuq', () => {
    const out = stripNikud(kedushah);
    expect(out).not.toMatch(POINTS);
    expect(out).toContain('כל־הארץ');
    expect(out).toContain('כבודו׃');
    expect(stripNikud('בָּרוּךְ אַתָּה יְהֹוָה')).toBe('ברוך אתה יהוה');
  });
});

describe('toPhraseLines', () => {
  const samples = [
    ...ashHe.map((s) => plain(parseSegment(s, 'he'))),
    ...ashEn.map((s) => plain(parseSegment(s, 'en'))),
    ...edotHe.map((s) => plain(parseSegment(s, 'he'))),
    ...edotEn.map((s) => plain(parseSegment(s, 'en'))),
  ];
  const words = (t: string) => t.split(/\s+/).filter(Boolean);

  it.each([42, 30, 20])('keeps lines within maxChars=%i and never splits words', (maxChars) => {
    for (const text of samples) {
      const lines = toPhraseLines(text, { maxChars });
      expect(lines.length).toBeGreaterThan(1);
      for (const line of lines) {
        expect(line).toBe(line.trim());
        expect(line.length).toBeGreaterThan(0);
        expect(visibleLength(line)).toBeLessThanOrEqual(maxChars);
      }
      expect(lines.flatMap(words)).toEqual(words(text));
    }
  });

  it('breaks at clause punctuation', () => {
    expect(toPhraseLines('Blessed are You. The Holy King: amen; so, too')).toEqual([
      'Blessed are You.',
      'The Holy King:',
      'amen;',
      'so, too',
    ]);
    expect(toPhraseLines('one, two, three', { maxChars: 8 })).toEqual(['one,', 'two,', 'three']);
  });

  it('keeps an overlong single word whole', () => {
    expect(toPhraseLines('a supercalifragilistic b', { maxChars: 5 })).toEqual(['a', 'supercalifragilistic', 'b']);
  });

  it('treats newlines as hard breaks and ignores empty input', () => {
    expect(toPhraseLines('one\ntwo')).toEqual(['one', 'two']);
    expect(toPhraseLines('   ')).toEqual([]);
  });
});
