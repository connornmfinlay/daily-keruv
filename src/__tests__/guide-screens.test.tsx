import { render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import KashrutScreen from '../../app/(tabs)/kashrut';
import ShabbatScreen from '../../app/(tabs)/shabbat';
import TopicScreen from '../../app/topic/[section]/[id]';
import { setLanguage } from '../i18n';
import { getKashrutFact, getShabbatFact } from '../lib/daily';
import { useSettings, type Location } from '../state/settings';
import { useStreak } from '../state/streak';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useLocalSearchParams: jest.fn(),
  Stack: { Screen: () => null },
}));

const params = useLocalSearchParams as jest.Mock;

const jerusalem: Location = {
  name: 'Jerusalem',
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
};

// Sunday 27 Sep 2026, 08:00 in Jerusalem. The coming Shabbat (3 Oct) is also Shemini Atzeret.
const NOW = new Date('2026-09-27T05:00:00Z');
const DAY = '2026-09-27';

const initialSettings = useSettings.getState();
const initialStreak = useStreak.getState();

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  useSettings.setState(
    { ...initialSettings, location: jerusalem, tradition: 'ashkenazi', candleLightingMinutes: 40, havdalahMinutes: 0 },
    true,
  );
  useStreak.setState({ ...initialStreak, shabbatotKept: 3 }, true);
  await setLanguage('en');
});

afterEach(() => {
  jest.useRealTimers();
});

describe('ShabbatScreen', () => {
  it("shows the fact of the day, this week's times, the counter and topics", async () => {
    await render(<ShabbatScreen />);
    expect(screen.getByText(getShabbatFact(DAY, 'ashkenazi').en)).toBeTruthy();
    expect(screen.getByText('This Shabbat and Yom Tov')).toBeTruthy();
    expect(screen.getByTestId('shabbat-candles')).toHaveTextContent(/^Fri \d{1,2}:\d\d\sPM$/);
    expect(screen.getByTestId('shabbat-havdalah')).toHaveTextContent(/^Sat \d{1,2}:\d\d\sPM$/);
    expect(screen.getByTestId('shabbat-kept')).toHaveTextContent('3');
    expect(screen.getByText('Shabbatot and Yom Tov kept')).toBeTruthy();
    expect(screen.getByTestId('topic-candle-lighting')).toHaveTextContent('Candle lighting');
    expect(screen.getByTestId('topic-melachot')).toHaveTextContent('The 39 melachot');
  });

  it('asks for a location when none is set, but still shows the counter', async () => {
    useSettings.setState({ location: null });
    await render(<ShabbatScreen />);
    expect(screen.getByTestId('shabbat-open-settings')).toBeTruthy();
    expect(screen.queryByTestId('shabbat-candles')).toBeNull();
    expect(screen.getByTestId('shabbat-kept')).toHaveTextContent('3');
  });

  it('shows topics in Hebrew', async () => {
    await setLanguage('he');
    await render(<ShabbatScreen />);
    expect(screen.getByTestId('topic-candle-lighting')).toHaveTextContent('הדלקת נרות');
    expect(screen.getByText('השבת והחג הקרובים')).toBeTruthy();
    expect(screen.getByText(getShabbatFact(DAY, 'ashkenazi').he)).toBeTruthy();
  });
});

describe('KashrutScreen', () => {
  it('shows the fact of the day and the topic list', async () => {
    useSettings.setState({ tradition: 'sephardi' });
    await render(<KashrutScreen />);
    expect(screen.getByText(getKashrutFact(DAY, 'sephardi').en)).toBeTruthy();
    expect(screen.getByTestId('topic-meat-and-dairy')).toHaveTextContent('Meat and dairy');
    expect(screen.getByTestId('topic-pesach-kitniyot')).toHaveTextContent('Pesach and kitniyot');
  });
});

describe('TopicScreen', () => {
  it('shows only the Ashkenazi items for an Ashkenazi user', async () => {
    params.mockReturnValue({ section: 'kashrut', id: 'pesach-kitniyot' });
    await render(<TopicScreen />);
    expect(screen.getByText('Pesach and kitniyot')).toBeTruthy();
    expect(screen.getAllByText('Ashkenazi custom').length).toBeGreaterThan(0);
    expect(screen.queryByText('Sephardi custom')).toBeNull();
    expect(screen.getByText('Source: Rema, Orach Chaim 453:1')).toBeTruthy();
  });

  it('shows only the Sephardi items for a Sephardi user', async () => {
    useSettings.setState({ tradition: 'sephardi' });
    params.mockReturnValue({ section: 'kashrut', id: 'pesach-kitniyot' });
    await render(<TopicScreen />);
    expect(screen.getAllByText('Sephardi custom').length).toBeGreaterThan(0);
    expect(screen.queryByText('Ashkenazi custom')).toBeNull();
  });

  it('says so when the topic does not exist', async () => {
    params.mockReturnValue({ section: 'siddur', id: 'nope' });
    await render(<TopicScreen />);
    expect(screen.getByText('This topic could not be found.')).toBeTruthy();
  });
});
