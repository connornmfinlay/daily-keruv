import { resolveService, type Nusach, type ServiceId, type SiddurSectionId } from '../siddur';
import type { SiddurFlags } from '../siddurFlags';
import { AMIDAH_NOTES, amidahMatchText, buildRows, withAmidahNotes, type SiddurRow } from '../siddurReader';

const plain: SiddurFlags = {
  yaalehVeyavo: false,
  yaalehOccasion: null,
  alHanissim: null,
  hallel: null,
  hallelBracha: false,
  tachanun: true,
  lamenatzeach: true,
  avinuMalkeinu: false,
  rainPhrase: 'moridHatal',
  rainRequest: 'tenBeracha',
  aseretYemeiTeshuva: false,
  aneinu: false,
  omerDay: null,
  isRestDay: false,
  roshChodesh: false,
  cholHamoed: false,
  ledavid: false,
  sukkot: false,
  fastDay: null,
  motzaeiShabbat: false,
  motzaeiYomTov: null,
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

  describe('basic mode', () => {
    // Real segments from Sefaria's Ashkenaz Shema and Nefilat Apayim (Shacharit and Minchah).
    const SHEMA: Sample = {
      shema: [
        '<small>יחיד אומר</small>',
        'אֵל מֶֽלֶךְ נֶאֱמָן:',
        '<b>שְׁמַ<big>ע</big> יִשְׂרָאֵל יְהֹוָה אֱלֹהֵֽינוּ יְהֹוָה אֶחָ<big>ד</big>:</b>',
        '<small>בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד:</small>',
      ],
      nefilatApayim: ['<b>רַחוּם וְחַנּוּן</b> חָטָֽאתִי לְפָנֶֽיךָ יְהֹוָה מָלֵא רַחֲמִים'],
      tachanun: ['<b>רַחוּם וְחַנּוּן</b> חָטָֽאתִי לְפָנֶֽיךָ יְהֹוָה מָלֵא רַחֲמִים'],
    };
    const basicNotes = (nusach: Nusach, service: ServiceId, basic: boolean) => {
      const { sections } = build(nusach, service, SHEMA);
      return withAmidahNotes(sections, nusach, service, { basic }).map(order);
    };

    it('adds the sourced Shema and Tachanun cues only in basic mode', () => {
      expect(basicNotes('ashkenaz', 'shacharit', true)).toEqual([
        [1, 2, 'shema-note-shemaCoverEyes', 3, 'shema-note-baruchShem', 4],
        ['nefilatApayim-note-tachanunLean', 1],
      ]);
      expect(basicNotes('ashkenaz', 'mincha', true)).toEqual([['tachanun-note-tachanunLean', 1]]);
      expect(basicNotes('ashkenaz', 'shacharit', false).flat().filter((x) => typeof x === 'string')).toEqual([]);
    });

    describe('the source "בלחש:" label before Baruch Shem (Edot)', () => {
      const EDOT_SHEMA: Sample = {
        shema: ['<small><small>בלחש:</small> בָּרוּךְ, שֵׁם כְּבוֹד מַלְכוּתוֹ, לְעוֹלָם וָעֶד:</small> '],
      };
      const styles = (basic: boolean) => {
        const { sections } = build('edot', 'shacharit', EDOT_SHEMA);
        const rows = withAmidahNotes(sections, 'edot', 'shacharit', { basic }).flat();
        return { rows, prayer: rows.find((r) => !r.note)!.he!.runs.map((r) => r.style) };
      };

      it('is dropped when the app cue is shown (basic on)', () => {
        const { rows, prayer } = styles(true);
        expect(noteIds(rows)).toEqual(['shema-note-baruchShem']);
        expect(prayer).toEqual(['normal']);
      });

      it('is kept when the app cue is not shown (basic off)', () => {
        const { rows, prayer } = styles(false);
        expect(noteIds(rows)).toEqual([]);
        expect(prayer).toEqual(['instruction', 'normal']);
      });
    });

    it('keeps the lean on the arm to Ashkenaz, and every cue has a source', () => {
      const { sections } = build('edot', 'shacharit', { shema: SHEMA.shema });
      expect(noteIds(withAmidahNotes(sections, 'edot', 'shacharit', { basic: true }).flat())).toEqual([
        'shema-note-shemaCoverEyes',
        'shema-note-baruchShem',
      ]);
      for (const n of AMIDAH_NOTES) expect(n.source).toMatch(/Shulchan Aruch|Tur/);
    });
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
