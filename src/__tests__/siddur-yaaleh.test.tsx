import { render, screen, waitFor } from '@testing-library/react-native';

import { SiddurReader } from '../components/siddur/SiddurReader';
import { setLanguage } from '../i18n';
import { allRequests } from '../lib/siddur';
import type { ServiceId } from '../lib/siddur';
import real from '../lib/__tests__/fixtures/yaaleh.json';
import { useSettings } from '../state/settings';
import { useSiddur } from '../state/siddur';
import { useTextStyle } from '../state/textStyle';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));

// Real Sefaria HTML: Ashkenaz Temple Service 1-3 (3 holds the occasions inline), Edot Amida
// 33-39 (heading, opening, one segment per occasion, closing), Ashkenaz Birkat HaMazon lines.
const ASHKENAZ_TEMPLE = {
  he: ['<b>רְצֵה</b> יְהֹוָה', '<small>בראש חדש ובחול המועד אומרים זה:</small>', real.ashkenazTemple3],
  en: ['Be pleased', '<i>On Rosh Chodesh say:</i>', "Our God… on this day of: Rosh Chodesh/Matzos/Sukkos"],
};
const EDOT_AMIDA = { he: ['<b>רְצֵה</b> יְהֹוָה', ...real.edotAmida34to39], en: [] };
const ASHKENAZ_BH = { he: [real.ashkenazBirkatHamazon38, real.ashkenazBirkatHamazon44], en: [] };
const OTHER = { he: ['<b>שָׁלוֹם</b>'], en: ['Peace'] };

const mockStore = {
  has: jest.fn(async () => true),
  get: jest.fn(async (ref: string) => ({
    ref,
    ...(ref.endsWith('Amidah, Temple Service')
      ? ASHKENAZ_TEMPLE
      : ref.endsWith('Weekday Shacharit, Amida')
        ? EDOT_AMIDA
        : ref.endsWith('Birkat HaMazon')
          ? ASHKENAZ_BH
          : OTHER),
  })),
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
const ROSH_CHODESH = new Date('2026-10-12T06:00:00Z'); // 1 Cheshvan 5787
const ORDINARY = new Date('2026-10-20T06:00:00Z');
const initialStyle = useTextStyle.getState();

async function renderReader(now: Date, service: ServiceId = 'shacharit') {
  await render(<SiddurReader service={service} now={now} initialNumToRender={1000} />);
  await waitFor(() => expect(screen.queryByText(/will appear once it is downloaded/)).toBeNull());
}

describe("Ya'aleh V'Yavo occasion lines", () => {
  beforeEach(async () => {
    useTextStyle.setState(initialStyle, true);
    useSettings.setState({ location: JERUSALEM, tradition: 'ashkenazi' });
    useSiddur.setState({ nusach: 'ashkenaz', status: 'complete', lastError: null });
    await setLanguage('en');
  });

  it.each(['he', 'interlinear', 'sideBySide', 'koren', 'heEnInstructions'] as const)(
    "Ashkenaz (%s layout): today's line is highlighted, the others dimmed",
    async (layout) => {
      useTextStyle.setState({ layouts: { ...initialStyle.layouts, siddur: layout } });
      await renderReader(ROSH_CHODESH);
      const id = 'amidahTempleService-3-he';
      expect(screen.getByTestId(`${id}-1-today`)).toHaveTextContent(/Rosh Chodesh \(say today\)/);
      expect(screen.getByTestId(`${id}-1-text`)).toHaveTextContent(/^ר.*:$/);
      expect(screen.getByTestId(`${id}-2-other`)).toHaveStyle({ opacity: 0.45 });
      expect(screen.getByTestId(`${id}-2-label`)).toHaveTextContent('Pesach');
      expect(screen.getByTestId(`${id}-3-other`)).toHaveTextContent(/Sukkot/);
      // The text around the lines stays, and the source's own small labels are not repeated.
      expect(screen.getByTestId(`${id}-0`)).toHaveTextContent(/יַעֲלֶה וְיָבֹא/);
      expect(screen.getByTestId(`${id}-4`)).toHaveTextContent(/^זָכְרֵ/);
      expect(screen.getByTestId(id)).not.toHaveTextContent(/לר"ח:/);
    },
  );

  it('works in basic instructions mode, with labels in Hebrew', async () => {
    useTextStyle.setState({ instructions: 'basic' });
    await setLanguage('he');
    await renderReader(ROSH_CHODESH);
    expect(screen.getByTestId('amidahTempleService-3-he-1-label')).toHaveTextContent('ראש חודש (אומרים היום)');
    expect(screen.getByTestId('amidahTempleService-3-he-2-label')).toHaveTextContent('פסח');
  });

  it('Birkat HaMazon on an ordinary day: every line labelled, none highlighted', async () => {
    await renderReader(ORDINARY, 'birkatHamazon');
    expect(screen.getByTestId('birkatHamazon-1-he-0-plain')).toHaveTextContent(/Rosh Chodesh/);
    expect(screen.getByTestId('birkatHamazon-2-he-0-plain')).toHaveTextContent(/Yom Kippur/);
    expect(screen.queryByText(/say today/)).toBeNull();
  });

  it.each(['full', 'basic'] as const)(
    "Edot (%s mode): Ya'aleh V'Yavo reads as prayer text with today's line highlighted",
    async (instructions) => {
      useTextStyle.setState({ instructions });
      useSettings.setState({ tradition: 'sephardi' });
      useSiddur.setState({ nusach: 'edot' });
      await renderReader(ROSH_CHODESH);
      // Opening and closing are shown, not collapsed behind "Show note".
      expect(screen.queryByTestId('amidah-3-he-toggle')).toBeNull();
      expect(screen.getByTestId('amidah-3-he')).toHaveTextContent(/יַעֲלֶה וְיָבֹא/);
      expect(screen.queryByTestId('amidah-7-he-toggle')).toBeNull();
      expect(screen.getByTestId('amidah-7-he')).toHaveTextContent(/לְרַחֵם בּוֹ/);
      expect(screen.getByTestId('amidah-4-he-0-today')).toHaveTextContent(/Rosh Chodesh \(say today\)/);
      expect(screen.getByTestId('amidah-5-he-0-other')).toHaveTextContent(/Pesach/);
      expect(screen.getByTestId('amidah-6-he-0-other')).toHaveTextContent(/Sukkot/);
    },
  );
});
