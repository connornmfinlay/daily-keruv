import {
  asPrayerText,
  normalizeDivineName,
  parseSegment,
  stripCantillation,
  stripNikud,
  toPhraseLines,
  visibleLength,
  withoutCommentary,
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
    // The <small> around the whole Kedushah is the source's print size, not an instruction.
    expect(seg.runs.some((r) => r.style === 'instruction')).toBe(false);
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

// Real segments from Sefaria (Edot HaMizrach: Shaliehsaboo Edition; Ashkenaz: Metsudah).
const EDOT_KADDISH =
  '<small><b>יִתְגַּדַּל</b> וְיִתְקַדַּשׁ שְׁמֵהּ רַבָּא. <small>[אָמֵן]</small> בְּעָלְמָא דִּי בְרָא, כִּרְעוּתֵה, וְיַמְלִיךְ מַלְכוּתֵה, וְיַצְמַח פֻּרְקָנֵה, וִיקָרֵב מְשִׁיחֵהּ. <small>[אָמֵן]</small> בְּחַיֵּיכוֹן וּבְיוֹמֵיכוֹן וּבְחַיֵּי דְכָל בֵּית יִשְׂרָאֵל, בַּעֲגָלָא וּבִזְמַן קָרִיב, וְאִמְרוּ אָמֵן. <small>[אָמֵן]</small> יְהֵא שְׁמֵיהּ רַבָּא מְבָרַךְ לְעָלַם וּלְעָלְמֵי עָלְמַיָּא יִתְבָּרַךְ. וְיִשְׁתַּבַּח. וְיִתְפָּאַר. וְיִתְרוֹמַם. וְיִתְנַשֵּׂא. וְיִתְהַדָּר. וְיִתְעַלֶּה. וְיִתְהַלָּל שְׁמֵהּ דְּקֻדְשָׁא, בְּרִיךְ הוּא. <small>[אָמֵן]</small> לְעֵלָּא מִן כָּל בִּרְכָתָא שִׁירָתָא, תֻּשְׁבְּחָתָא וְנֶחֱמָתָא, דַּאֲמִירָן בְּעָלְמָא, וְאִמְרוּ אָמֵן. <small>[אָמֵן]</small></small>';
const EDOT_OSEH_SHALOM =
  '<small>יפסע שלש פסיעות לאחור<br><b>עוֹשֶׂה</b> שָׁלוֹם בִּמְרוֹמָיו. הוּא בְּרַחֲמָיו יַעֲשֶׂה שָׁלוֹם עָלֵינוּ וְעַל כָּל עַמּוֹ יִשְׂרָאֵל. וְאִמְרוּ אָמֵן. <small>[אָמֵן]</small></small>   ';
const EDOT_HALLEL_LO_LANU =
  '<b><small>לֹ֤א</small></b><small> <small>(תהילים קט״ו:א׳-ב׳)</small> לָ֥נוּ יְהֹוָ֗ה לֹ֫א לָ֥נוּ כִּֽי־לְ֭שִׁמְךָ תֵּ֣ן כָּב֑וֹד עַל־חַ֝סְדְּךָ֗ עַל־אֲמִתֶּֽךָ׃ </small>';
const EDOT_NACHEM =
  '<small><b>בתשעה באב</b> אומרים: <b>נַחֵם</b> יְהֹוָה אֱלֹהֵֽינוּ אֶת אֲבֵלֵי צִיּוֹן וְאֶת אֲבֵלֵי יְרוּשָׁלַיִם,</small>';
const EDOT_VEAHAVTA =
  '<b>וְאָ֣הַבְתָּ֔</b> <small>(דברים ו ה)</small> אֵ֖ת יְהֹוָ֣ה אֱלֹהֶ֑יךָ בְּכׇל־לְבָבְךָ֥ וּבְכׇל־נַפְשְׁךָ֖ וּבְכׇל־מְאֹדֶֽךָ׃ וּקְשַׁרְתָּ֥ם לְא֖וֹת עַל־יָדֶ֑ךָ <small>ימשמש בתפלין של יד <small>(בא"ח וארא הכ"א)</small></small> וְהָי֥וּ לְטֹטָפֹ֖ת';
const EDOT_INSTRUCTION =
  '<small>קדושת יוצר צריך לאמרה מיושב ואם היה עומד צריך שישב <small>(בא"ח שמות ה"ב)</small></small> ';
const EDOT_BARUCH_SHEM = '<small><small>בלחש:</small> בָּרוּךְ, שֵׁם כְּבוֹד מַלְכוּתוֹ, לְעוֹלָם וָעֶד:</small> ';
const ASHKENAZ_BARUCH_SHEM = '<small>בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד:</small>';

const instructionText = (seg: Segment) =>
  seg.runs
    .filter((r) => r.style === 'instruction')
    .map((r) => r.text.trim())
    .filter(Boolean);

describe('parseSegment: prayer text printed small', () => {
  it('shows the Edot Kaddish (an unclosed-style whole-segment <small>) as prayer, with small [אמן]s', () => {
    const seg = parseSegment(EDOT_KADDISH, 'he');
    expect(seg.kind).toBe('text');
    expect(seg.runs[0]).toEqual({ text: 'יִתְגַּדַּל', style: 'bold' });
    expect(nfc(seg.runs[1].text)).toContain(nfc('וְיִתְקַדַּשׁ שְׁמֵהּ רַבָּא'));
    expect(seg.runs[1].style).toBe('normal');
    expect(instructionText(seg)).toEqual(Array(5).fill('[אָמֵן]'));
    // Without the closing tag (as some segments leave it) the result is the same.
    expect(parseSegment(EDOT_KADDISH.replace(/<\/small>$/, ''), 'he').runs).toEqual(seg.runs);
  });

  it('keeps a small first line muted when a bold prayer line follows it', () => {
    const seg = parseSegment(EDOT_OSEH_SHALOM, 'he');
    expect(seg.runs[0]).toEqual({ text: 'יפסע שלש פסיעות לאחור\n', style: 'instruction' });
    expect(seg.runs[1]).toEqual({ text: 'עוֹשֶׂה', style: 'bold' });
    expect(seg.runs[2].style).toBe('normal');
    expect(instructionText(seg)).toEqual(['יפסע שלש פסיעות לאחור', '[אָמֵן]']);
  });

  it('treats the <small> after a small bold opener as prayer, keeping the verse reference small', () => {
    const seg = parseSegment(EDOT_HALLEL_LO_LANU, 'he');
    expect(seg.kind).toBe('text');
    expect(seg.runs[0]).toEqual({ text: 'לֹ֤א', style: 'bold' });
    expect(instructionText(seg)).toEqual(['(תהילים קט״ו:א׳-ב׳)']);
  });

  it('keeps a short label before the bold prayer word muted', () => {
    const seg = parseSegment(EDOT_NACHEM, 'he');
    expect(seg.runs.map((r) => r.style)).toEqual(['bold', 'instruction', 'bold', 'normal']);
    expect(seg.runs[1].text).toBe(' אומרים: ');
  });

  it('leaves small print after an ordinary bold opener muted', () => {
    const seg = parseSegment(EDOT_VEAHAVTA, 'he');
    expect(instructionText(seg)).toEqual(['(דברים ו ה)', 'ימשמש בתפלין של יד (בא"ח וארא הכ"א)']);
  });

  it('keeps a genuine small-print instruction a note', () => {
    const seg = parseSegment(EDOT_INSTRUCTION, 'he');
    expect(seg.kind).toBe('note');
  });

  it('shows Baruch Shem as prayer text, keeping only its "בלחש:" label muted', () => {
    const edotSeg = parseSegment(EDOT_BARUCH_SHEM, 'he');
    expect(edotSeg).toEqual({
      kind: 'text',
      runs: [
        { text: 'בלחש: ', style: 'instruction' },
        { text: 'בָּרוּךְ, שֵׁם כְּבוֹד מַלְכוּתוֹ, לְעוֹלָם וָעֶד:', style: 'normal' },
      ],
      footnotes: [],
    });
    const ashSeg = parseSegment(ASHKENAZ_BARUCH_SHEM, 'he');
    expect(ashSeg.kind).toBe('text');
    expect(ashSeg.runs).toEqual([{ text: 'בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד:', style: 'normal' }]);
  });

  it.each([
    // Edot Arvit, The Shema 6: the label is unmarked inside the same <small>.
    ['Edot Arvit', '<small>בלחש: בָּרוּךְ, שֵּׁם כְּבוֹד מַלְכוּתוֹ, לְעוֹלָם וָעֶד:</small> ', 'בָּרוּךְ, שֵּׁם כְּבוֹד מַלְכוּתוֹ, לְעוֹלָם וָעֶד:'],
    // Edot Bedtime Shema 10: a double space after the label and a dagesh on the shin of שם.
    ['Edot Bedtime Shema', '<small><small>בלחש:</small>  בָּרוּךְ שֵּׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד:</small> ', 'בָּרוּךְ שֵּׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד:'],
  ])('shows Baruch Shem as prayer text in the %s form', (_, html, prayer) => {
    const seg = parseSegment(html, 'he');
    expect(seg.kind).toBe('text');
    expect(seg.runs).toEqual([
      { text: 'בלחש: ', style: 'instruction' },
      { text: prayer, style: 'normal' },
    ]);
  });

  it('only applies to Hebrew', () => {
    expect(parseSegment('<small><b>Yitgadal</b> veyitkadash</small>', 'en').runs[1].style).toBe('instruction');
  });

  it('keeps unmarked repetition counts and short unvocalised lines inside prayer small print muted', () => {
    // Edot Arvit, Barchu 4 (end) and Counting of the Omer 2 (excerpt).
    const barchu = parseSegment(
      '<small><b>לְשֵׁם</b> יִחוּד קֻדְשָׁא בְּרִיךְ הוּא, וּמַעֲשֵׂ֥ה יָ֝דֵ֗ינוּ כּוֹנְנֵֽהוּ׃ שתי פעמים</small> ',
      'he',
    );
    expect(instructionText(barchu)).toEqual(['שתי פעמים']);
    const omer = parseSegment(
      "<small><b>לְשֵׁם</b> יִחוּד קֻדְשָׁא, וּֽמַעֲשֵׂ֥ה יָ֝דֵ֗ינוּ כּוֹנְנֵֽהוּ: (ב' פעמים)<br>רִבּוֹן עָֽלְמָא, טִיבוּ סַגִּי<br><br>יש אומרים נוסך קצרה<br>לְשֵׁם יִחוּד קֻדְשָׁא בְּרִיךְ הוּא</small>",
      'he',
    );
    expect(instructionText(omer)).toEqual(["(ב' פעמים)", 'יש אומרים נוסך קצרה']);
    // Vocalised prayer text is never touched.
    expect(nfc(plain(parseSegment('<small><b>פַּעֲמַיִם</b> בְּאַהֲבָה</small>', 'he')))).toBe(nfc('פַּעֲמַיִם בְּאַהֲבָה'));
    expect(instructionText(parseSegment('<small><b>פַּעֲמַיִם</b> בְּאַהֲבָה</small>', 'he'))).toEqual([]);
  });

  it('keeps a lone bold small label (Edot Omer date) as a note', () => {
    const seg = parseSegment('<b><small>ט"ז ניסן</small></b>   ', 'he');
    expect(seg.kind).toBe('note');
    expect(seg.runs).toEqual([{ text: 'ט"ז ניסן', style: 'instruction' }]);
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

describe('withoutCommentary', () => {
  const seg = (runs: { text: string; style: 'normal' | 'instruction' | 'bold' }[], footnotes: string[] = []) => ({
    kind: 'text' as const,
    runs,
    footnotes,
  });
  const long = 'הערה ארוכה מאד שמסבירה את הדין בפרטי פרטים ובמקורות רבים';

  it('drops notes and footnotes and keeps headings', () => {
    expect(withoutCommentary({ kind: 'note', runs: [{ text: 'x', style: 'instruction' }], footnotes: [] })).toBeNull();
    const h = { kind: 'heading' as const, runs: [{ text: 'עמידה', style: 'heading' as const }], footnotes: ['f'] };
    expect(withoutCommentary(h)).toEqual({ ...h, footnotes: [] });
    expect(withoutCommentary(seg([{ text: 'שמע', style: 'normal' }], ['note']))?.footnotes).toEqual([]);
  });

  it('keeps short labels and mid-line small print, drops long commentary on its own line', () => {
    const out = withoutCommentary(
      seg([
        { text: 'בקיץ:', style: 'instruction' },
        { text: ' מוריד הטל. ', style: 'normal' },
        { text: long, style: 'instruction' },
        { text: ' סוף\n', style: 'normal' },
        { text: long, style: 'instruction' },
      ]),
    );
    expect(out?.runs.map((r) => r.text).join('|')).toBe(`בקיץ:| מוריד הטל. |${long}| סוף`);
  });

  it('tidies the brackets left behind and returns null when nothing is left', () => {
    const out = withoutCommentary(
      seg([
        { text: 'עשה (', style: 'normal' },
        { text: long, style: 'instruction' },
        { text: ') שלום', style: 'normal' },
      ]),
    );
    // Mid-line small print stays; a leading long note alone is dropped entirely.
    expect(out?.runs.length).toBe(3);
    expect(withoutCommentary(seg([{ text: long, style: 'instruction' }]))).toBeNull();
    const gap = withoutCommentary(
      seg([
        { text: 'עשה (', style: 'normal' },
        { text: '\n' + long, style: 'instruction' },
        { text: ' השלום) שלום', style: 'normal' },
      ]),
    );
    expect(gap?.runs.map((r) => r.text).join('')).toBe('עשה (השלום) שלום');
  });
});

describe('asPrayerText', () => {
  it('turns small print into ordinary text', () => {
    const out = asPrayerText({ kind: 'note', runs: [{ text: 'עננו', style: 'instruction' }], footnotes: ['f'] });
    expect(out).toEqual({ kind: 'text', runs: [{ text: 'עננו', style: 'normal' }], footnotes: [] });
  });
});
