import { render, screen, waitFor } from '@testing-library/react-native';

import { SiddurReader } from '../components/siddur/SiddurReader';
import { setLanguage } from '../i18n';
import { allRequests } from '../lib/siddur';
import type { InstructionsMode, TextLayout } from '../lib/textStyle';
import { useSettings } from '../state/settings';
import { useSiddur } from '../state/siddur';
import { useSiddurNotes } from '../state/siddurNotes';
import { useTextStyle } from '../state/textStyle';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));

// Shaped like Sefaria's Metsudah text: a halachic note, then the prayer (Modim with a footnote).
const PATRIARCHS = {
  he: ['<small>המתפלל צריך שיכוין בליבו</small>', 'אֲדֹנָי שְׂפָתַי תִּפְתָּח', '<b>בָּרוּךְ</b> אַתָּה יְהֹוָה אֱלֹהֵֽינוּ וֵאלֹהֵי אֲבוֹתֵֽינוּ'],
  en: ['<i>When reciting Shemoneh Esrei, observe these rules.</i>', 'My Master, open my lips', 'Blessed are You'],
};
const THANKSGIVING = {
  he: ['<small>כשאומר מודים כורע ראשו וגופו</small>', '<b>מוֹדִים</b> אֲנַחְנוּ לָךְ'],
  en: [
    '<i>At the words, </i>We are thankful,<i> bend forward.</i>',
    'We are thankful<sup class="footnote-marker">1</sup><i class="footnote">Bow in gratitude.</i> to You',
  ],
};
// Real Hebrew segments from Sefaria's Ashkenaz Shema and Nefilat Apayim.
const SHEMA = {
  he: [
    '<small>יחיד אומר</small>',
    '<b>שְׁמַ<big>ע</big> יִשְׂרָאֵל יְהֹוָה אֱלֹהֵֽינוּ יְהֹוָה אֶחָ<big>ד</big>:</b>',
    '<small>בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד:</small>',
  ],
  en: [],
};
const NEFILAT = { he: ['<b>רַחוּם וְחַנּוּן</b> חָטָֽאתִי לְפָנֶֽיךָ יְהֹוָה'], en: [] };
const OTHER = { he: ['<b>שָׁלוֹם</b>'], en: ['Peace'] };

const textFor = (ref: string) =>
  ref.endsWith('Amidah, Patriarchs')
    ? PATRIARCHS
    : ref.endsWith('Amidah, Thanksgiving')
      ? THANKSGIVING
      : ref.endsWith('Blessings of the Shema, Shema')
        ? SHEMA
        : ref.endsWith('Nefilat Apayim')
          ? NEFILAT
          : OTHER;

const mockStore = {
  has: jest.fn(async () => true),
  get: jest.fn(async (ref: string) => ({ ref, ...textFor(ref) })),
  stat: jest.fn(async () => ({ stored: allRequests('ashkenaz').length, bytes: 1 })),
  pin: jest.fn(async () => {}),
  unpin: jest.fn(async () => {}),
  isRestNow: () => false,
};
jest.mock('../state/textStore', () => ({ getTextStore: () => mockStore }));

const JERUSALEM = {
  name: 'Jerusalem',
  latitude: 31.7781,
  longitude: 35.2354,
  timeZone: 'Asia/Jerusalem',
  israel: true,
};
// A Tuesday with Tachanun.
const NOW = new Date('2026-10-20T06:00:00Z');
const initialStyle = useTextStyle.getState();

async function renderReader(siddur: TextLayout, instructions: InstructionsMode, kavanahNotes = true) {
  useTextStyle.setState({ layouts: { ...initialStyle.layouts, siddur }, instructions, kavanahNotes });
  await render(<SiddurReader service="shacharit" now={NOW} initialNumToRender={1000} />);
  await waitFor(() => expect(screen.queryByText(/will appear once it is downloaded/)).toBeNull());
}

describe('Siddur instructions mode and kavanah notes', () => {
  beforeEach(async () => {
    useTextStyle.setState(initialStyle, true);
    useSiddurNotes.setState({ collapsed: [] });
    useSettings.setState({ location: JERUSALEM, tradition: 'ashkenazi' });
    useSiddur.setState({ nusach: 'ashkenaz', status: 'complete', lastError: null });
    await setLanguage('en');
  });

  it.each(['he', 'interlinear', 'koren', 'sideBySide'] as const)(
    'basic mode in the %s layout hides the commentary and keeps the bundled notes',
    async (layout) => {
      await renderReader(layout, 'basic');
      expect(screen.queryByTestId('amidah-1-he')).toBeNull();
      expect(screen.queryByTestId('amidahThanksgiving-1-he')).toBeNull();
      expect(screen.queryByTestId('amidahThanksgiving-1-en')).toBeNull();
      expect(screen.queryByTestId('amidahThanksgiving-2-en-footnote')).toBeNull();
      expect(screen.getByTestId('amidahThanksgiving-2-he')).toHaveTextContent(/מוֹדִים אֲנַחְנוּ לָךְ/);
      expect(screen.getByTestId('amidah-note-steps-note')).toBeTruthy();
      expect(screen.getByTestId('amidahThanksgiving-note-modim-note')).toBeTruthy();
      expect(screen.queryByText('יחיד אומר')).toBeNull();
      expect(screen.getByTestId('shema-note-shemaCoverEyes-note')).toBeTruthy();
      expect(screen.getByTestId('shema-note-baruchShem-note')).toBeTruthy();
      expect(screen.getByTestId('nefilatApayim-note-tachanunLean-note')).toBeTruthy();
      // The app's own kavanah notes are not source commentary: they stay.
      expect(screen.getByTestId('kavanah-body-shema')).toBeTruthy();
    },
  );

  it('shows the bundled notes in English in the Hebrew with English instructions layout', async () => {
    await renderReader('heEnInstructions', 'basic');
    expect(screen.queryByTestId('amidahThanksgiving-1-he')).toBeNull();
    expect(screen.getByTestId('amidahThanksgiving-note-modim-en')).toHaveTextContent(/Bow at “Modim”/);
    expect(screen.queryByTestId('amidahThanksgiving-note-modim-he')).toBeNull();
    expect(screen.getByTestId('shema-note-shemaCoverEyes-en')).toHaveTextContent(/Cover your eyes/);
  });

  it('full mode keeps the source notes and footnotes, without the basic-only cues', async () => {
    await renderReader('interlinear', 'full');
    expect(screen.getByTestId('amidahThanksgiving-1-he')).toBeTruthy();
    expect(screen.getByTestId('amidahThanksgiving-2-en-footnote')).toBeTruthy();
    expect(screen.getByTestId('amidahThanksgiving-note-modim-note')).toBeTruthy();
    expect(screen.queryByTestId('shema-note-shemaCoverEyes-note')).toBeNull();
    expect(screen.queryByTestId('nefilatApayim-note-tachanunLean-note')).toBeNull();
  });

  it('the English only layout stays full even in basic mode', async () => {
    await renderReader('en', 'basic');
    expect(screen.getByTestId('amidahThanksgiving-1-en')).toHaveTextContent(/bend forward/);
    expect(screen.getByTestId('amidahThanksgiving-2-en-footnote')).toBeTruthy();
    expect(screen.queryByTestId('shema-note-shemaCoverEyes-note')).toBeNull();
  });

  it('hides the kavanah notes and lesson links when off, keeping the compass', async () => {
    await renderReader('koren', 'full', false);
    expect(screen.queryByTestId('kavanah-body-shema')).toBeNull();
    expect(screen.queryByTestId('kavanah-shema')).toBeNull();
    expect(screen.getByTestId('face-jerusalem')).toBeTruthy();
  });
});
