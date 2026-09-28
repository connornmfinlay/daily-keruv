import { fireEvent, render, screen } from '@testing-library/react-native';
import { Animated, Pressable, Text, View } from 'react-native';

import { StreakCard } from '../components/StreakCard';
import { setLanguage } from '../i18n';
import { usePartner } from '../state/partner';
import { useStreak } from '../state/streak';

// Touch lazily-exported RN components at file load, outside the per-test timeout.
void [Animated, Pressable, Text, View];

const DAY = '2026-10-14';
const initialPartner = usePartner.getState();
const initialStreak = useStreak.getState();

describe('StreakCard together state', () => {
  beforeEach(async () => {
    usePartner.setState(initialPartner, true);
    useStreak.setState(initialStreak, true);
    await setLanguage('en');
  });

  it('shows no together row when not paired', async () => {
    await render(<StreakCard today={DAY} />);
    expect(screen.queryByTestId('streak-together')).toBeNull();
  });

  it('shows both initials and that nobody is done yet', async () => {
    usePartner.setState({ paired: true });
    await render(<StreakCard today={DAY} />);
    expect(screen.getByTestId('streak-avatar-me')).toHaveTextContent('Y');
    expect(screen.getByTestId('streak-avatar-partner')).toHaveTextContent('P');
    expect(screen.getByTestId('streak-together-status')).toHaveTextContent('Not done yet today');
  });

  it('lets me mark my part after my partner already completed today', async () => {
    usePartner.setState({ paired: true, partnerLastDay: DAY });
    useStreak.setState({ current: 1, lastCountedDay: DAY });
    await render(<StreakCard today={DAY} />);
    expect(screen.getByTestId('streak-together-status')).toHaveTextContent('Your partner is done; your turn!');
    expect(screen.getByTestId('streak-avatar-partner').props.accessibilityState).toEqual({ checked: true });
    await fireEvent.press(screen.getByTestId('streak-mark-done'));
    expect(screen.getByTestId('streak-together-status')).toHaveTextContent('You both did it today!');
    expect(screen.getByTestId('streak-avatar-me').props.accessibilityState).toEqual({ checked: true });
    expect(screen.getByTestId('streak-done')).toBeTruthy();
    // The joint day was already counted: marking mine does not count it twice.
    expect(useStreak.getState().current).toBe(1);
  });

  it('shows when only I am done', async () => {
    usePartner.setState({ paired: true, myLastDay: DAY, partnerLastDay: '2026-10-13' });
    await render(<StreakCard today={DAY} />);
    expect(screen.getByTestId('streak-together-status')).toHaveTextContent(/waiting for your partner/);
    expect(screen.queryByTestId('streak-mark-done')).toBeNull();
  });
});
