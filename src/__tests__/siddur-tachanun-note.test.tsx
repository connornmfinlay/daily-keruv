import { render, screen, waitFor } from '@testing-library/react-native';

import { SiddurReader } from '../components/siddur/SiddurReader';
import { setLanguage } from '../i18n';
import { allRequests, type ServiceId } from '../lib/siddur';
import type { TextLayout } from '../lib/textStyle';
import { useSettings } from '../state/settings';
import { useSiddur } from '../state/siddur';
import { useTextStyle } from '../state/textStyle';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));

const mockStore = {
  has: jest.fn(async () => true),
  get: jest.fn(async (ref: string) => ({ ref, he: ['<b>שָׁלוֹם</b>'], en: ['Peace'] })),
  stat: jest.fn(async () => ({ stored: allRequests('ashkenaz').length, bytes: 1 })),
  pin: jest.fn(async () => {}),
  unpin: jest.fn(async () => {}),
  isRestNow: () => false,
};
jest.mock('../state/textStore', () => ({ getTextStore: () => mockStore }));

const JERUSALEM = { name: 'Jerusalem', latitude: 31.7781, longitude: 35.2354, timeZone: 'Asia/Jerusalem', israel: true };
// Tuesday 9 Cheshvan 5787, with Tachanun; Wednesday 1 Kislev 5787, Rosh Chodesh; Friday 26 Cheshvan.
const TUESDAY = new Date('2026-10-20T06:00:00Z');
const ROSH_CHODESH = new Date('2026-11-11T06:00:00Z');
const FRIDAY_MINCHA = new Date('2026-11-06T11:00:00Z');
const initialStyle = useTextStyle.getState();

async function renderReader(service: ServiceId, now: Date, layout: TextLayout = 'interlinear') {
  useTextStyle.setState({ layouts: { ...initialStyle.layouts, siddur: layout } });
  await render(<SiddurReader service={service} now={now} initialNumToRender={1000} />);
  await waitFor(() => expect(screen.queryByText(/will appear once it is downloaded/)).toBeNull());
}

describe('Siddur Tachanun note', () => {
  beforeEach(async () => {
    useTextStyle.setState(initialStyle, true);
    useSettings.setState({ location: JERUSALEM, tradition: 'ashkenazi' });
    useSiddur.setState({ nusach: 'ashkenaz', status: 'complete', lastError: null });
    await setLanguage('en');
  });

  it('when Tachanun is said, one line at its start says when else it is skipped', async () => {
    await renderReader('shacharit', TUESDAY);
    expect(screen.getByTestId('vidui-tachanun-en')).toHaveTextContent(/house of mourning/);
    expect(screen.getByTestId('vidui-tachanun-he')).toHaveTextContent(/בבית האבל/);
    expect(screen.getByTestId('vidui-tachanun-source')).toHaveTextContent('SA OC 131:4');
  });

  it('gives the reason where Tachanun would be, in the Hebrew with English instructions layout', async () => {
    await renderReader('shacharit', ROSH_CHODESH, 'heEnInstructions');
    expect(screen.getByTestId('vidui-tachanun-en')).toHaveTextContent('No Tachanun today: Rosh Chodesh.');
    expect(screen.queryByTestId('vidui-tachanun-he')).toBeNull();
  });

  it('at Mincha before Shabbat, in Hebrew only', async () => {
    useSettings.setState({ tradition: 'sephardi' });
    useSiddur.setState({ nusach: 'edot' });
    await renderReader('mincha', FRIDAY_MINCHA, 'he');
    expect(screen.getByTestId('vidui-tachanun-he')).toHaveTextContent('אין תחנון במנחה זו, כי הלילה שבת.');
    expect(screen.queryByTestId('vidui-tachanun-en')).toBeNull();
  });
});
