import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import { SiddurReader } from '../components/siddur/SiddurReader';
import { setLanguage } from '../i18n';
import { allRequests } from '../lib/siddur';
import type { TextLayout } from '../lib/textStyle';
import { useSettings } from '../state/settings';
import { useSiddur } from '../state/siddur';
import { useSiddurNotes } from '../state/siddurNotes';
import { useTextStyle } from '../state/textStyle';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));

// Shaped like Sefaria's Metsudah text (Patriarchs and Modim).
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

async function renderReader(siddur: TextLayout, actionMarkers = true, instructions: 'full' | 'basic' = 'full') {
  useTextStyle.setState({ layouts: { ...initialStyle.layouts, siddur }, actionMarkers, instructions });
  await render(<SiddurReader service="shacharit" now={NOW} initialNumToRender={1000} />);
  await waitFor(() => expect(screen.queryByText(/will appear once it is downloaded/)).toBeNull());
}

describe('Siddur action markers', () => {
  beforeEach(async () => {
    useTextStyle.setState(initialStyle, true);
    useSiddurNotes.setState({ collapsed: [] });
    useSettings.setState({ location: JERUSALEM, tradition: 'ashkenazi' });
    useSiddur.setState({ nusach: 'ashkenaz', status: 'complete', lastError: null });
    await setLanguage('en');
  });

  it.each(['he', 'interlinear', 'koren', 'sideBySide', 'heEnInstructions'] as const)(
    'puts triangles in the Hebrew in the %s layout; pressing one shows the action, again hides it',
    async (layout) => {
      await renderReader(layout);
      const he = screen.getByTestId('amidah-3-he');
      const bend = within(he).getByTestId('amidah-3-action-0');
      expect(bend).toHaveTextContent(/▼/);
      expect(bend.props.accessibilityRole).toBe('button');
      expect(bend.props.accessibilityLabel).toBe('Bend your knees');
      expect(within(he).getByTestId('amidah-3-action-1').props.accessibilityLabel).toBe('Bow');
      expect(within(he).getByTestId('amidah-3-action-2').props.accessibilityLabel).toMatch(/Straighten up at God's Name/);
      expect(he).toHaveTextContent(/בָּרוּךְ/);
      expect(screen.queryByTestId('amidah-3-action-text')).toBeNull();
      await fireEvent.press(bend);
      expect(screen.getByTestId('amidah-3-action-text')).toHaveTextContent(/Bend your knees/);
      expect(screen.getByTestId('amidah-3-action-text')).toHaveTextContent(/Shulchan Aruch OC 113:7/);
      await fireEvent.press(bend);
      expect(screen.queryByTestId('amidah-3-action-text')).toBeNull();
      // Modim: bow at the first word, straighten at the Name (shown when the text reaches it).
      expect(screen.getByTestId('amidahThanksgiving-2-action-0').props.accessibilityLabel).toMatch(/^Bow/);
    },
  );

  it('keeps the triangles in basic mode', async () => {
    await renderReader('he', true, 'basic');
    expect(screen.getByTestId('amidah-3-action-0')).toBeTruthy();
  });

  it('puts the triangles at the start of the English in the English only layout', async () => {
    await renderReader('en');
    const en = screen.getByTestId('amidah-3-en');
    expect(within(en).getByTestId('amidah-3-action-0')).toBeTruthy();
    expect(within(en).getByTestId('amidah-3-action-2')).toBeTruthy();
    await fireEvent.press(within(en).getByTestId('amidah-3-action-1'));
    expect(screen.getByTestId('amidah-3-action-text')).toHaveTextContent(/Bow/);
  });

  it('shows the action in Hebrew in the Hebrew UI', async () => {
    await setLanguage('he');
    await renderReader('he');
    const bend = screen.getByTestId('amidah-3-action-0');
    expect(bend.props.accessibilityLabel).toBe('כורעים בברכיים');
    await fireEvent.press(bend);
    expect(screen.getByTestId('amidah-3-action-text')).toHaveTextContent(/כורעים בברכיים/);
  });

  it('shows no triangles when the setting is off', async () => {
    await renderReader('he', false);
    expect(screen.getByTestId('amidah-3-he')).toHaveTextContent(/בָּרוּךְ/);
    expect(screen.queryByTestId('amidah-3-action-0')).toBeNull();
    expect(screen.queryByText(/▼/)).toBeNull();
  });
});
