import { act, fireEvent, render, screen } from '@testing-library/react-native';

import ProgressScreen from '../../app/progress';
import { CelebrationModal } from '../components/CelebrationModal';
import { setLanguage } from '../i18n';
import { BADGES, initialProgress, LEVELS } from '../lib/progress';
import { useProgress } from '../state/progress';
import { useStreak } from '../state/streak';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success' },
}));

const DAY = '2026-09-27';
const initialProgressStore = useProgress.getState();
const initialStreak = useStreak.getState();

beforeEach(async () => {
  useProgress.setState(initialProgressStore, true);
  useStreak.setState(initialStreak, true);
  await setLanguage('en');
});

describe('ProgressScreen', () => {
  it('shows the level path with the current level, badges, Shabbatot and best streak', async () => {
    useProgress.setState({
      progress: { ...initialProgress, xp: 420, badges: ['first-mitzvah'] },
      badgeDates: { 'first-mitzvah': DAY },
    });
    useStreak.setState({ shabbatotKept: 3, best: 12 });
    await render(<ProgressScreen />);

    expect(screen.getByTestId('progress-xp')).toHaveTextContent('420');
    expect(screen.getByTestId('progress-shabbatot')).toHaveTextContent('3');
    expect(screen.getByTestId('progress-best')).toHaveTextContent('12');
    for (const l of LEVELS) expect(screen.getByText(l.name.en)).toBeTruthy();
    expect(screen.getByTestId('level-2').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getAllByTestId('level-current')).toHaveLength(1);

    for (const b of BADGES) expect(screen.getByTestId(`badge-${b.id}`)).toBeTruthy();
    expect(screen.getByTestId('badge-first-mitzvah-status')).toHaveTextContent('Earned Sep 27, 2026');
    expect(screen.getByTestId('badge-streak-7-status')).toHaveTextContent('Not yet earned');
    expect(screen.getByText(BADGES.find((b) => b.id === 'streak-7')!.description.en)).toBeTruthy();
  });
});

describe('CelebrationModal', () => {
  it('shows a new badge once and not again after it is dismissed', async () => {
    await render(<CelebrationModal />);
    expect(screen.queryByTestId('celebration-modal')).toBeNull();

    await act(() => {
      useProgress.getState().recordAction({ type: 'mitzvahRead', mitzvahId: 'm1' }, DAY);
    });
    expect(screen.getByTestId('celebration-modal')).toBeTruthy();
    expect(screen.getByText('New badge!')).toBeTruthy();
    expect(screen.getByTestId('celebration-name')).toHaveTextContent('First Mitzvah');

    await fireEvent.press(screen.getByTestId('celebration-continue'));
    expect(screen.queryByTestId('celebration-modal')).toBeNull();

    await act(() => {
      useProgress.getState().recordAction({ type: 'mitzvahRead', mitzvahId: 'm2' }, '2026-09-28');
    });
    expect(screen.queryByTestId('celebration-modal')).toBeNull();
  });

  it('celebrates a level-up, then the badges earned with it, one at a time', async () => {
    await render(<CelebrationModal />);
    await act(() => {
      useProgress.getState().recordAction({ type: 'streakMilestone', days: 7 }, DAY);
      useProgress.getState().recordAction({ type: 'streakMilestone', days: 30 }, DAY);
    });
    // 7 days: badge. 30 days: 250 XP → Pilgrim, plus the 30-day badge.
    expect(screen.getByTestId('celebration-name')).toHaveTextContent('One Week Together');
    await fireEvent.press(screen.getByTestId('celebration-continue'));
    expect(screen.getByText('New level!')).toBeTruthy();
    expect(screen.getByTestId('celebration-name')).toHaveTextContent('Pilgrim');
    await fireEvent.press(screen.getByTestId('celebration-continue'));
    expect(screen.getByTestId('celebration-name')).toHaveTextContent('A Month of Days');
    await fireEvent.press(screen.getByTestId('celebration-continue'));
    expect(screen.queryByTestId('celebration-modal')).toBeNull();
  });
});
