import { act, fireEvent, render, screen } from '@testing-library/react-native';

import HomeScreen from '../../app/(tabs)/index';
import { setLanguage } from '../i18n';
import { getKashrutFact, getMitzvahOfDay, getShabbatFact } from '../lib/daily';
import { useSettings, type Location } from '../state/settings';
import { useStreak } from '../state/streak';

const jerusalem: Location = {
  name: 'Jerusalem',
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
};

// Fixed clock: 08:00 in Jerusalem (IDT, UTC+3) on Sunday 27 Sep 2026.
const NOW = new Date('2026-09-27T05:00:00Z');
const DAY = '2026-09-27';

const initialSettings = useSettings.getState();
const initialStreak = useStreak.getState();

describe('HomeScreen', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ now: NOW });
    useSettings.setState({ ...initialSettings, location: jerusalem, tradition: 'ashkenazi' }, true);
    useStreak.setState(initialStreak, true);
    await setLanguage('en');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders greeting, mitzvah, both facts and the streak card', async () => {
    await render(<HomeScreen />);
    expect(screen.getByTestId('jerusalem-backdrop', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('Good morning')).toBeTruthy();
    expect(screen.getByText(getMitzvahOfDay(DAY, 'ashkenazi').titleEn)).toBeTruthy();
    expect(screen.getByText(getShabbatFact(DAY, 'ashkenazi').en)).toBeTruthy();
    expect(screen.getByText(getKashrutFact(DAY, 'ashkenazi').en)).toBeTruthy();
    expect(screen.getByTestId('streak-card')).toBeTruthy();
    expect(screen.getByText('Joint streak')).toBeTruthy();
    expect(screen.getByText('Parsha of the week')).toBeTruthy();
    expect(screen.getByTestId('home-compass-button')).toBeTruthy();
    expect(screen.getByText('Face Jerusalem')).toBeTruthy();
  });

  it('shows zmanim in the location time zone with the next prayer', async () => {
    await render(<HomeScreen />);
    const card = screen.getByTestId('zmanim-card');
    expect(card).toHaveTextContent(/Shacharit now, until/);
    expect(card).toHaveTextContent(/Sunrise \(netz\)\s*6:\d\d\sAM/);
    expect(screen.queryByTestId('zmanim-open-settings')).toBeNull();
  });

  it('prompts for a location when none is set', async () => {
    useSettings.setState({ location: null });
    await render(<HomeScreen />);
    expect(screen.getByText("Set your location to see today's zmanim.")).toBeTruthy();
    expect(screen.getByTestId('zmanim-open-settings')).toBeTruthy();
  });

  it('marks today done for me', async () => {
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByTestId('streak-mark-done'));
    await act(() => jest.runOnlyPendingTimers());
    expect(useStreak.getState().current).toBe(1);
    expect(useStreak.getState().lastCountedDay).toBe(DAY);
    expect(screen.getByTestId('streak-current')).toHaveTextContent('1');
    expect(screen.getByText('Done for today ✓')).toBeTruthy();
    expect(screen.queryByTestId('streak-mark-done')).toBeNull();
  });

  it('shows content in Hebrew when the language is Hebrew', async () => {
    await setLanguage('he');
    await render(<HomeScreen />);
    expect(screen.getByText(getMitzvahOfDay(DAY, 'ashkenazi').titleHe)).toBeTruthy();
    expect(screen.getByText('מצוות היום')).toBeTruthy();
  });
});
