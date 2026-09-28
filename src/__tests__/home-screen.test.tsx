import { act, fireEvent, render, screen } from '@testing-library/react-native';

import HomeScreen from '../../app/(tabs)/index';
import { setLanguage } from '../i18n';
import { getFactOfDay, getMitzvahOfDay } from '../lib/daily';
import { initialProgress, XP_RULES } from '../lib/progress';
import { useProgress } from '../state/progress';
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
const initialProgressStore = useProgress.getState();

describe('HomeScreen', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ now: NOW });
    useSettings.setState({ ...initialSettings, location: jerusalem, tradition: 'ashkenazi' }, true);
    useStreak.setState(initialStreak, true);
    useProgress.setState(initialProgressStore, true);
    await setLanguage('en');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders greeting, mitzvah, one fact of the day and the streak card', async () => {
    await render(<HomeScreen />);
    expect(screen.getByTestId('jerusalem-backdrop', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('Good morning')).toBeTruthy();
    expect(screen.getByText(getMitzvahOfDay(DAY, 'ashkenazi').titleEn)).toBeTruthy();
    const { kind, fact } = getFactOfDay(DAY, 'ashkenazi');
    expect(screen.getByText(fact.en)).toBeTruthy();
    expect(screen.getByTestId(`${kind}-fact-card`)).toBeTruthy();
    for (const other of ['shabbat', 'kashrut', 'family'].filter((k) => k !== kind)) {
      expect(screen.queryByTestId(`${other}-fact-card`)).toBeNull();
    }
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

  it('shows the level, inside the streak card, with XP and the next level', async () => {
    useProgress.setState({ progress: { ...initialProgress, xp: 100 } });
    await render(<HomeScreen />);
    expect(screen.getByTestId('level-card')).toBeTruthy();
    expect(screen.getByText('Traveller')).toBeTruthy();
    expect(screen.getByTestId('level-xp')).toHaveTextContent('100 XP');
    expect(screen.getByText('50 XP to Pilgrim')).toBeTruthy();
    expect(screen.getByTestId('level-ring').props.accessibilityValue.now).toBe(67);
  });

  it('awards XP once for reading the mitzvah and the fact', async () => {
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByTestId('mitzvah-read'));
    expect(screen.queryByTestId('mitzvah-read')).toBeNull();
    expect(screen.getByTestId('mitzvah-read-done')).toBeTruthy();
    await fireEvent.press(screen.getByTestId(`${getFactOfDay(DAY, 'ashkenazi').kind}-fact-card-read`));
    const expected = XP_RULES.mitzvahRead + XP_RULES.factRead;
    expect(useProgress.getState().progress.xp).toBe(expected);
    // Tapping again is not possible and recording again gives nothing.
    const { fact } = getFactOfDay(DAY, 'ashkenazi');
    expect(useProgress.getState().recordAction({ type: 'factRead', factId: fact.id }, DAY).gained).toBe(0);
    expect(screen.getByTestId('level-xp')).toHaveTextContent(`${expected} XP`);
  });

  it('awards XP for marking today done', async () => {
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByTestId('streak-mark-done'));
    await act(() => jest.runOnlyPendingTimers());
    expect(useProgress.getState().progress.xp).toBe(XP_RULES.dayCompleted);
  });
});
