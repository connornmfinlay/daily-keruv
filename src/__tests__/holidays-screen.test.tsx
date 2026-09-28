import { fireEvent, render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import GuideTab from '../../app/(tabs)/guide';
import TopicScreen from '../../app/topic/[section]/[id]';
import { HolidaysGuide } from '../components/HolidaysGuide';
import { setLanguage } from '../i18n';
import { useSettings, type Location } from '../state/settings';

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

// Sunday 27 Sep 2026, 08:00 in Jerusalem: Sukkot is under way (it began on Saturday 26th).
const NOW = new Date('2026-09-27T05:00:00Z');

const initialSettings = useSettings.getState();

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  useSettings.setState({ ...initialSettings, location: jerusalem, tradition: 'ashkenazi' }, true);
  await setLanguage('en');
});

afterEach(() => {
  jest.useRealTimers();
});

describe('HolidaysGuide', () => {
  it('shows the current holiday first, then the rest in calendar order', async () => {
    await render(<HolidaysGuide />);
    expect(screen.getByTestId('holidays-next-card')).toBeTruthy();
    expect(screen.getByTestId('holidays-next-link')).toHaveTextContent(/^Sukkot \(with Shemini Atzeret and Simchat Torah\)/);
    expect(screen.getByTestId('holidays-next-when')).toHaveTextContent('Happening now');
    expect(screen.getByText('Begins 15 Tishrei 5787')).toBeTruthy();
    const order = screen.getAllByTestId(/^holiday-[a-z-]+$/).map((n) => n.props.testID);
    expect(order.slice(0, 3)).toEqual(['holiday-sukkot', 'holiday-rosh-chodesh', 'holiday-chanukah']);
    expect(order).toHaveLength(15);
    expect(order[order.length - 1]).toBe('holiday-yom-kippur');
  });

  it('counts the days when the next holiday is still ahead', async () => {
    jest.setSystemTime(new Date('2026-10-05T05:00:00Z'));
    await render(<HolidaysGuide />);
    expect(screen.getByTestId('holidays-next-when')).toHaveTextContent('In 6 days');
    expect(screen.getByTestId('holidays-next-link')).toHaveTextContent(/^Rosh Chodesh/);
  });

  it('works in Hebrew', async () => {
    await setLanguage('he');
    await render(<HolidaysGuide />);
    expect(screen.getByTestId('holiday-yom-kippur')).toHaveTextContent(/^יום כיפור/);
    expect(screen.getByText('מתחיל ט״ו תשרי תשפ״ז')).toBeTruthy();
    expect(screen.getByTestId('holidays-next-when')).toHaveTextContent('מתקיים עכשיו');
  });
});

describe('GuideTab holidays switch', () => {
  it('switches between Shabbat, Kashrut and Holidays', async () => {
    await render(<GuideTab />);
    expect(screen.getByTestId('shabbat-fact-card')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('guide-switch-holidays'));
    expect(screen.getByTestId('holidays-next-card')).toBeTruthy();
    expect(screen.queryByTestId('shabbat-fact-card')).toBeNull();
    expect(screen.getByText('Holidays')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('guide-switch-kashrut'));
    expect(screen.getByTestId('kashrut-fact-card')).toBeTruthy();
    expect(screen.queryByTestId('holidays-next-card')).toBeNull();
  });
});

describe('Holiday detail screen', () => {
  it('shows the Yom Kippur sections, sources and the five afflictions', async () => {
    params.mockReturnValue({ section: 'holidays', id: 'yom-kippur' });
    await render(<TopicScreen />);
    expect(screen.getByText('Yom Kippur')).toBeTruthy();
    expect(screen.getByText('Before the holiday: what to get')).toBeTruthy();
    expect(screen.getByText('What we do')).toBeTruthy();
    expect(screen.getByText('What we avoid')).toBeTruthy();
    expect(screen.getByText('Customs')).toBeTruthy();
    expect(screen.getByText('In the siddur')).toBeTruthy();
    expect(screen.getByTestId('holiday-avoid-0')).toHaveTextContent(/leather shoes/);
    expect(screen.getByText('Source: Mishnah Yoma 8:1; Shulchan Aruch, Orach Chaim 611:1')).toBeTruthy();
    expect(screen.getByText(/^Next: 10 Tishrei 5788/)).toBeTruthy();
  });

  it('shows the lead time for the lulav set on Sukkot', async () => {
    params.mockReturnValue({ section: 'holidays', id: 'sukkot' });
    await render(<TopicScreen />);
    expect(screen.getByText('Plan ahead: about 4 weeks')).toBeTruthy();
    expect(screen.getByText(/^Next: 15 Tishrei 5787 \(Happening now\)$/)).toBeTruthy();
  });

  it('shows only the tradition-tagged items for the chosen tradition', async () => {
    params.mockReturnValue({ section: 'holidays', id: 'pesach' });
    await render(<TopicScreen />);
    expect(screen.getAllByText('Ashkenazi custom').length).toBeGreaterThan(0);
    expect(screen.queryByText('Sephardi custom')).toBeNull();
  });

  it('is shown in Hebrew', async () => {
    await setLanguage('he');
    params.mockReturnValue({ section: 'holidays', id: 'tisha-bav' });
    await render(<TopicScreen />);
    expect(screen.getByText('תשעה באב')).toBeTruthy();
    expect(screen.getByText('לפני החג: מה להשיג')).toBeTruthy();
    expect(screen.getByText('ממה נמנעים')).toBeTruthy();
  });

  it('says so when the holiday does not exist', async () => {
    params.mockReturnValue({ section: 'holidays', id: 'nope' });
    await render(<TopicScreen />);
    expect(screen.getByText('This topic could not be found.')).toBeTruthy();
  });
});
