import { resolveService, type Nusach, type ServiceId, type SiddurSectionId } from '../siddur';
import type { SiddurFlags } from '../siddurFlags';
import { amidahMatchText, buildRows, withAmidahNotes, type SiddurRow } from '../siddurReader';

const plain: SiddurFlags = {
  yaalehVeyavo: false,
  alHanissim: null,
  hallel: null,
  hallelBracha: false,
  tachanun: true,
  rainPhrase: 'moridHatal',
  rainRequest: 'tenBeracha',
  aseretYemeiTeshuva: false,
  aneinu: false,
  omerDay: null,
  isRestDay: false,
  roshChodesh: false,
  cholHamoed: false,
  ledavid: false,
  fastDay: null,
  motzaeiShabbat: false,
  yomTovThisWeek: false,
};
const TUE = 2;
const opts = { nikud: true, kabbalisticName: false };

type Sample = Partial<Record<SiddurSectionId, string[]>>;

// Short real segments from Sefaria's "Siddur Ashkenaz" (one node per blessing).
const ASHKENAZ: Sample = {
  shema: ['אֲדֹנָי שְׂפָתַי תִּפְתָּח'],
  amidah: [
    '<small>המתפלל צריך שיכוין בליבו פירוש המילות</small>',
    'אֲדֹנָי שְׂפָתַי תִּפְתָּח וּפִי יַגִּיד תְּהִלָּתֶֽךָ:',
    '<b>בָּרוּךְ</b> אַתָּה יְהֹוָה אֱלֹהֵֽינוּ וֵאלֹהֵי אֲבוֹתֵֽינוּ אֱלֹהֵי אַבְרָהָם',
  ],
  amidahKedushah: [
    '<small>קהל וחזן:</small>',
    '<b>נְקַדֵּשׁ</b> אֶת־שִׁמְךָ בָּעוֹלָם',
    '<b>קָדוֹשׁ קָדוֹשׁ קָדוֹשׁ יְהֹוָה צְבָאוֹת</b>',
  ],
  amidahThanksgiving: [
    '<small>כשאומר מודים כורע ראשו וגופו כאגמון</small>',
    '<b>מוֹדִים</b> אֲנַֽחְנוּ לָךְ שָׁאַתָּה הוּא יְהֹוָה',
    '<small><b>מוֹדִים</b> אֲנַֽחְנוּ לָךְ שָׁאַתָּה הוּא יְהֹוָה אֱלֹהֵֽינוּ</small>',
  ],
  amidahConcluding: [
    'יִהְיוּ לְרָצוֹן אִמְרֵי פִי',
    'עֹשֶׂה (<small>בעשי"ת</small> הַשָּׁלוֹם) שָׁלוֹם בִּמְרוֹמָיו הוּא יַעֲשֶׂה שָׁלוֹם עָלֵֽינוּ',
  ],
};

// Short real segments from Sefaria's "Siddur Edot HaMizrach" (the whole Amidah is one node).
const EDOT: Sample = {
  amidah: [
    '<big><b>עמידה לשחרית של יום חול</b></big>',
    '<b>אֲ֭דֹנָי</b> שְׂפָתַ֣י תִּפְתָּ֑ח וּ֝פִ֗י יַגִּ֥יד תְּהִלָּתֶֽךָ׃',
    '<b>בָּרוּךְ</b> אַתָּה יְהֹוָה, אֱלֹהֵֽינוּ וֵֽאלֹהֵי אֲבוֹתֵֽינוּ, אֱלֹהֵי אַבְרָהָם',
    '<small><b>נַקְדִּישָׁךְ וְנַעֲרִיצָךְ</b>, כְּנֹֽעַם שִֽׂיחַ סוֹד שַׂרְפֵי קֹֽדֶשׁ</small>',
    '<b>אַתָּה</b> קָדוֹשׁ וְשִׁמְךָ קָדוֹשׁ: בָּרוּךְ אַתָּה יֹהֵוָהֵ, הָאֵל הַקָּדוֹשׁ:',
    '<small>בברכת "מודים" יכרע ב"מודים" ויזקוף בשם</small>',
    '<b>מוֹדִים</b> אֲנַֽחְנוּ לָךְ, שֶׁאַתָּה הוּא יְהֹוָה',
    '<b>עֹשֶׂה</b> שָׁלוֹם <small><small>בעשרת ימי תשובה אומר:</small> הַשָּׁלוֹם</small> בִּמְרוֹמָיו',
  ],
};

function build(nusach: Nusach, service: ServiceId, sample: Sample, o = opts) {
  const sections = resolveService(nusach, service, plain, TUE)
    .filter((r) => r.include && sample[r.section.id])
    .map((r) => ({
      id: r.section.id,
      rows: buildRows({ he: sample[r.section.id], en: [] }, r, o),
    }));
  return { sections, withNotes: withAmidahNotes(sections, nusach, service) };
}

const noteIds = (rows: SiddurRow[]) => rows.filter((r) => r.note).map((r) => r.key);
const order = (rows: SiddurRow[]) => rows.map((r) => (r.note ? r.key : r.index));

describe('amidahMatchText', () => {
  it('drops markup marks, punctuation and parenthesised asides', () => {
    expect(amidahMatchText('עֹשֶׂה (בעשי"ת הַשָּׁלוֹם) שָׁלוֹם, בִּמְרוֹמָיו:')).toBe(
      'עשה שלום במרומיו',
    );
    expect(amidahMatchText('אֶת־שִׁמְךָ')).toBe('את שמך');
  });
});

describe('withAmidahNotes', () => {
  it('places each Ashkenaz note before its first matching segment, once', () => {
    const { withNotes } = build('ashkenaz', 'shacharit', ASHKENAZ);
    const [shema, avot, kedushah, modim, concluding] = withNotes;
    expect(noteIds(shema)).toEqual([]);
    expect(order(avot)).toEqual([1, 'amidah-note-steps', 2, 'amidah-note-avot', 3]);
    expect(order(kedushah)).toEqual([1, 'amidahKedushah-note-kedushah', 2, 3]);
    // Modim deRabbanan (segment 3) also matches but the note is shown once.
    expect(order(modim)).toEqual([1, 'amidahThanksgiving-note-modim', 2, 3]);
    expect(order(concluding)).toEqual([1, 'amidahConcluding-note-osehShalom', 2]);
  });

  it('uses the Ashkenaz bowing wording and marks note rows as instructions', () => {
    const { withNotes } = build('ashkenaz', 'maariv', ASHKENAZ);
    const avot = withNotes.flat().find((r) => r.key === 'amidah-note-avot')!;
    expect(avot.note).toBe(true);
    expect(avot.insert).toBe(false);
    expect(avot.he!.kind).toBe('instruction');
    expect(avot.en!.kind).toBe('instruction');
    expect(avot.en!.runs[0].text).toMatch(/bend your knees/);
    expect(avot.en!.runs[0].text).toMatch(/ask your rabbi/);
    expect(avot.en!.footnotes[0]).toMatch(/113:7/);
  });

  it('places the Edot notes inside the single Amidah section, even with the Name normalised off', () => {
    const { withNotes } = build('edot', 'mincha', EDOT, {
      nikud: false,
      kabbalisticName: true,
    });
    expect(order(withNotes[0])).toEqual([
      1,
      'amidah-note-steps',
      2,
      'amidah-note-avot',
      3,
      'amidah-note-kedushah',
      4,
      5,
      6,
      'amidah-note-modim',
      7,
      'amidah-note-osehShalom',
      8,
    ]);
    const avot = withNotes[0].find((r) => r.key === 'amidah-note-avot')!;
    expect(avot.en!.runs[0].text).toMatch(/^Bow at “Baruch”/);
  });

  it('leaves other services alone', () => {
    const sections = [
      {
        id: 'amidah' as const,
        rows: build('edot', 'shacharit', EDOT).sections[0].rows,
      },
    ];
    expect(noteIds(withAmidahNotes(sections, 'edot', 'birkatHamazon').flat())).toEqual([]);
  });
});
