import { formatRefuahNames, type RefuahEntry } from '../refuah';
import type { SiddurSectionId } from '../siddur';
import { withRefuahNames, type ReaderRow, type SiddurRow } from '../siddurReader';
import { parseSegment } from '../siddurText';

const entry = (e: Partial<RefuahEntry>): RefuahEntry => ({
  id: 'x',
  name: 'א',
  parentName: 'ב',
  gender: 'm',
  active: true,
  ...e,
});

describe('formatRefuahNames', () => {
  it('returns null for no active names', () => {
    expect(formatRefuahNames([])).toBeNull();
    expect(formatRefuahNames([entry({ active: false })])).toBeNull();
    expect(formatRefuahNames([entry({ name: '  ' })])).toBeNull();
  });

  it('formats one name by gender', () => {
    expect(formatRefuahNames([entry({})])).toEqual({
      he: 'לַחוֹלֶה א בֶּן ב',
      en: 'for the ailing א son of ב',
    });
    expect(formatRefuahNames([entry({ gender: 'f', name: 'Sarah', parentName: 'Leah' })])).toEqual({
      he: 'לַחוֹלָה Sarah בַּת Leah',
      en: 'for the ailing Sarah daughter of Leah',
    });
  });

  it('joins several active names with ve- and ", and"', () => {
    const r = formatRefuahNames([
      entry({}),
      entry({ name: 'ז', active: false }),
      entry({ name: ' ג ', parentName: 'ד', gender: 'f' }),
    ]);
    expect(r).toEqual({
      he: 'לַחוֹלֶה א בֶּן ב וְלַחוֹלָה ג בַּת ד',
      en: 'for the ailing א son of ב, and for the ailing ג daughter of ד',
    });
  });

  it('omits "son of" without a parent name', () => {
    expect(formatRefuahNames([entry({ parentName: '' })])?.he).toBe('לַחוֹלֶה א');
  });
});

// Live Sefaria segments (2026-09-29), trimmed.
const ASHK_HE = [
  '<b>רְפָאֵֽנוּ</b> יְהֹוָה וְנֵרָפֵא הוֹשִׁיעֵֽנוּ',
  '<small>מי שרוצה להתפלל על החולה יאמר כאן תחנה זו:</small>',
  '<small>יְהִי רָצוֹן מִלְּ֒פָנֶֽיךָ, רְפוּאַת הַנֶּֽפֶשׁ וּרְפוּאַת הַגּוּף, לַחוֹלֶה (פלוני/פלונית) בֶּן/בַּת (פלונית) בְּתוֹךְ שְׁאָר חוֹלֵי יִשְׂרָאֵל:</small>',
  'כִּי אֵל מֶֽלֶךְ רוֹפֵא נֶאֱמָן וְרַחֲמָן אָֽתָּה:',
];
const ASHK_EN = [
  'Heal us, Adonoy',
  '<i>If you wish to pray for the recovery of a sick person, you may do so here.</i>',
  '<small>May it be Your will, healing for the body, for the ailing (<i>name</i>) son/daughter of (<i>mother’s name</i>) among the ailing of Israel.</small>',
  'because You are the Almighty',
];
const ASHK_MAARIV_HE =
  '<b>רְפָאֵֽנוּ</b> יְהֹוָה וְנֵרָפֵא לְכָל מַכּוֹתֵֽינוּ כִּי אֵל מֶֽלֶךְ רוֹפֵא נֶאֱמָן וְרַחֲמָן אָֽתָּה: בָּרוּךְ אַתָּה יְהֹוָה רוֹפֵא חוֹלֵי עַמּוֹ יִשְׂרָאֵל:';
const ASHK_MAARIV_EN =
  'Heal us, Adonoy, Grant a complete healing to all our affliction because You are the Almighty, King.';
const EDOT_HE =
  '<b>רְפָאֵֽנוּ</b> יְהֹוָה וְנֵֽרָפֵא, וּלְכָל־מַכּוֹתֵֽינוּ. כִּי אֵל רוֹפֵא רַחְמָן וְנֶֽאֱמָן אָֽתָּה: בָּרוּךְ אַתָּה יֹהֹוֹהֹ, רוֹפֵא חוֹלֵי עַמּוֹ יִשְׂרָאֵל:';
const EDOT_EN =
  'Heal us, L·rd, &amp; all our wounds for, G·d You are a compassionate &amp; faithful healer. Blessed are You L·rd.';

const rows = (id: SiddurSectionId, he: string[], en: string[]): SiddurRow[] =>
  he.map((h, i) => ({
    key: `${id}-${i + 1}`,
    index: i + 1,
    he: parseSegment(h, 'he'),
    en: en[i] ? parseSegment(en[i], 'en') : null,
    insert: false,
  }));

const text = (r: ReaderRow, lang: 'he' | 'en') =>
  'refuahLink' in r ? `[${r.refuahLink}]` : (r[lang]?.runs.map((x) => x.text).join('') ?? '');

const NAMES = formatRefuahNames([entry({ name: 'משה', parentName: 'שרה' })]);

describe('withRefuahNames', () => {
  const ashk = () => [
    { id: 'amidahRedemption' as const, rows: rows('amidahRedemption', ['גְּאָלֵנוּ'], ['Redeem us']) },
    { id: 'amidahHealing' as const, rows: rows('amidahHealing', ASHK_HE, ASHK_EN) },
  ];

  it('leaves non-Amidah services alone', () => {
    const s = ashk();
    expect(withRefuahNames(s, 'ashkenaz', 'birkatHamazon', NAMES, true)).toEqual(s.map((x) => x.rows));
  });

  it('adds an "add names" link under the source instruction when there are no names', () => {
    const [, healing] = withRefuahNames(ashk(), 'ashkenaz', 'shacharit', null, true);
    expect(healing.map((r) => text(r, 'he'))[2]).toBe('[add]');
    expect(healing).toHaveLength(5);
  });

  it('fills the Ashkenaz placeholder in both languages and marks the row', () => {
    const [, healing] = withRefuahNames(ashk(), 'ashkenaz', 'shacharit', NAMES, true);
    const filled = healing[2] as SiddurRow;
    expect(filled.insert).toBe(true);
    expect(text(filled, 'he')).toContain('וּרְפוּאַת הַגּוּף, לַחוֹלֶה משה בֶּן שרה בְּתוֹךְ שְׁאָר');
    expect(text(filled, 'he')).not.toContain('פלוני');
    expect(text(filled, 'en')).toBe(
      'May it be Your will, healing for the body, for the ailing משה son of שרה among the ailing of Israel.',
    );
    expect(text(healing[3], 'he')).toBe('[edit]');
  });

  it('strips nikud from the names when nikud is off', () => {
    const [, healing] = withRefuahNames(ashk(), 'ashkenaz', 'mincha', NAMES, false);
    expect(text(healing[2], 'he')).toContain('לחולה משה בן שרה');
  });

  it('splits Ashkenaz Maariv (no printed insert) before its closing', () => {
    const s = [{ id: 'amidahHealing' as const, rows: rows('amidahHealing', [ASHK_MAARIV_HE], [ASHK_MAARIV_EN]) }];
    const [healing] = withRefuahNames(s, 'ashkenaz', 'maariv', NAMES, true);
    expect(healing.map((r) => text(r, 'en'))).toEqual([
      'Heal us, Adonoy, Grant a complete healing to all our affliction',
      expect.stringContaining('healing for the body, for the ailing משה son of שרה among the ailing of Israel.'),
      '[edit]',
      'because You are the Almighty, King.',
    ]);
    expect(text(healing[0], 'he')).toMatch(/מַכּוֹתֵֽינוּ$/);
    expect(text(healing[1], 'he')).toContain('אֱלֹהֵינוּ וֵאלֹהֵי אֲבוֹתֵינוּ');
    expect(text(healing[3], 'he')).toMatch(/^כִּי אֵל מֶֽלֶךְ רוֹפֵא/);
  });

  it('splits the Edot Amidah segment and inserts the bundled request', () => {
    const s = [
      {
        id: 'amidah' as const,
        rows: rows('amidah', ['וְרוֹפֵא חוֹלִים', EDOT_HE, 'תְּקַע'], ['heal the ill', EDOT_EN, 'Sound']),
      },
    ];
    const [amidah] = withRefuahNames(s, 'edot', 'shacharit', NAMES, true);
    expect(amidah).toHaveLength(6);
    const [, a, ins, edit, b] = amidah;
    expect(text(a, 'he')).toMatch(/מַכּוֹתֵֽינוּ\.$/);
    expect((ins as SiddurRow).insert).toBe(true);
    expect(text(ins, 'he')).toContain('אֱלֹהַי וֵאלֹהֵי אֲבוֹתַי');
    expect(text(ins, 'he')).toContain('לַחוֹלֶה משה בֶּן שרה בְּתוֹךְ');
    expect((ins as SiddurRow).he?.footnotes[0]).toMatch(/119:1/);
    expect(text(edit, 'he')).toBe('[edit]');
    expect(text(b, 'he')).toMatch(/^כִּי אֵל רוֹפֵא/);
    expect(text(a, 'en')).toBe('Heal us, L·rd, & all our wounds');
    expect(text(b, 'en')).toMatch(/^for, G·d You are/);
  });

  it('adds the link after the Edot Healing segment when there are no names', () => {
    const s = [{ id: 'amidah' as const, rows: rows('amidah', [EDOT_HE, 'תְּקַע'], [EDOT_EN, 'Sound']) }];
    const [amidah] = withRefuahNames(s, 'edot', 'maariv', null, true);
    expect(amidah.map((r) => text(r, 'he'))[1]).toBe('[add]');
  });
});
