import { fireEvent, render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import HomeScreen from '../../app/(tabs)/index';
import TopicScreen from '../../app/topic/[section]/[id]';
import { setLanguage } from '../i18n';
import { useHolidayChecklist } from '../state/holidayChecklist';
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

const initialSettings = useSettings.getState();
const initialChecklist = useHolidayChecklist.getState();

// Wednesday 25 Nov 2026: an ordinary weekday, with Chanukah about ten days off.
const IN_WINDOW = new Date('2026-11-25T07:00:00Z');

beforeEach(async () => {
  jest.useFakeTimers({ now: IN_WINDOW });
  useSettings.setState({ ...initialSettings, location: jerusalem, tradition: 'ashkenazi' }, true);
  useHolidayChecklist.setState(initialChecklist, true);
  await setLanguage('en');
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Home holiday card', () => {
  it('shows the lead-up to Chanukah with up to three items', async () => {
    await render(<HomeScreen />);
    expect(screen.getByTestId('holiday-card')).toBeTruthy();
    expect(screen.getByText('Chanukah')).toBeTruthy();
    expect(screen.getByText(/^In \d+ days · /)).toBeTruthy();
    expect(screen.getAllByTestId(/^holiday-card-item-/).length).toBeLessThanOrEqual(3);
    expect(screen.getAllByTestId(/^holiday-card-item-/).length).toBeGreaterThan(0);
  });

  it('is hidden when no holiday is within 21 days', async () => {
    jest.setSystemTime(new Date('2026-09-29T07:00:00Z'));
    await render(<HomeScreen />);
    expect(screen.queryByTestId('holiday-card')).toBeNull();
  });

  it('is hidden in the Shabbat and Yom Tov window', async () => {
    // Saturday 5 Dec 2026, midday in Jerusalem: Shabbat, and Chanukah is under way.
    jest.setSystemTime(new Date('2026-12-05T09:00:00Z'));
    await render(<HomeScreen />);
    expect(screen.queryByTestId('holiday-card')).toBeNull();
  });

  it('drops an item from the card once it is ticked on the holiday screen', async () => {
    const view = await render(<HomeScreen />);
    const first = screen.getAllByTestId(/^holiday-card-item-/)[0].props.testID as string;
    await view.unmount();

    params.mockReturnValue({ section: 'holidays', id: 'chanukah' });
    const detail = await render(<TopicScreen />);
    const n = Number(first.split('-').pop());
    const prepIndex = n; // Chanukah has no tradition-tagged prep items, so index equals n
    await fireEvent.press(screen.getByTestId(`holiday-prep-${prepIndex}`));
    expect(screen.getByTestId(`holiday-prep-${prepIndex}`).props.accessibilityState.checked).toBe(true);
    await detail.unmount();

    await render(<HomeScreen />);
    expect(screen.queryByTestId(first)).toBeNull();
  });
});

describe('Holiday prep checklist', () => {
  it('shows overdue items gently, not as an error', async () => {
    params.mockReturnValue({ section: 'holidays', id: 'chanukah' });
    // Chanukah items ask for up to 7 days ahead; with fewer days left they are "worth getting soon".
    jest.setSystemTime(new Date('2026-12-01T07:00:00Z'));
    await render(<TopicScreen />);
    expect(screen.getAllByText('Worth getting soon').length).toBeGreaterThan(0);
  });

  it('works in Hebrew', async () => {
    await setLanguage('he');
    await render(<HomeScreen />);
    expect(screen.getByText('חנוכה')).toBeTruthy();
  });
});
