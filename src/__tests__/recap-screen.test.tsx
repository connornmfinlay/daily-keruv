import { render, screen } from '@testing-library/react-native';

import RecapScreen from '../../app/recap';
import { RecapLink } from '../components/RecapLink';
import { setLanguage } from '../i18n';
import { civilDay } from '../lib/time';
import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';
import { useStreak } from '../state/streak';

const initialProgress = useProgress.getState();
const initialStreak = useStreak.getState();
const initialSettings = useSettings.getState();

beforeEach(async () => {
  useProgress.setState(initialProgress, true);
  useStreak.setState(initialStreak, true);
  useSettings.setState(initialSettings, true);
  await setLanguage('en');
});

describe('RecapScreen', () => {
  it('shows an encouraging message and no counts for an empty week', async () => {
    await render(<RecapScreen />);
    expect(screen.getByTestId('recap-message')).toBeTruthy();
    expect(screen.getByText(/counts, and so does rest/)).toBeTruthy();
    expect(screen.queryByTestId('recap-mitzvot')).toBeNull();
    expect(screen.queryByTestId('recap-xp')).toBeNull();
    expect(screen.queryByTestId('recap-grace')).toBeNull();
    expect(screen.getByTestId('recap-rest')).toBeTruthy();
    expect(screen.getByTestId('recap-prepare-link')).toBeTruthy();
  });

  it('lists this week’s activity, the streak and a neutral grace-day note', async () => {
    const today = civilDay(new Date());
    useProgress.setState({
      progress: { ...initialProgress.progress, done: { [`${today}|mitzvahRead|m1`]: true, [`${today}|prayerMarked|mincha`]: true } },
    });
    const [y, m, d] = today.split('-').map(Number);
    const sunday = new Date(Date.UTC(y, m - 1, d) - new Date(Date.UTC(y, m - 1, d)).getUTCDay() * 86_400_000)
      .toISOString()
      .slice(0, 10);
    useStreak.setState({ current: 3, best: 5, graceUsedWeek: sunday });
    await render(<RecapScreen />);
    // Saturday counts toward the week just ended only through Friday, so tolerate that day.
    const isSaturday = new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 6;
    if (!isSaturday) {
      expect(screen.getByTestId('recap-mitzvot')).toBeTruthy();
      expect(screen.getByTestId('recap-prayers')).toBeTruthy();
      expect(screen.getByTestId('recap-xp')).toBeTruthy();
    }
    expect(screen.getByTestId('recap-streak')).toBeTruthy();
    expect(screen.getByTestId('recap-grace')).toBeTruthy();
  });

  it('renders in Hebrew', async () => {
    await setLanguage('he');
    useSettings.setState({ language: 'he' });
    await render(<RecapScreen />);
    expect(screen.getByTestId('recap-message')).toHaveTextContent(/שבוע חדש/);
  });
});

describe('RecapLink', () => {
  it('appears on Friday only', async () => {
    const { rerender } = await render(<RecapLink today="2026-10-02" />);
    expect(screen.getByTestId('home-recap-link')).toBeTruthy();
    await rerender(<RecapLink today="2026-10-01" />);
    expect(screen.queryByTestId('home-recap-link')).toBeNull();
  });
});
