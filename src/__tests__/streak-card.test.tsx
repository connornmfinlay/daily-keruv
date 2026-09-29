import { fireEvent, render, screen } from '@testing-library/react-native';
import { Animated, Pressable, Text, View } from 'react-native';

import { StreakCard } from '../components/StreakCard';
import { setLanguage } from '../i18n';
import type { PartnerSync } from '../services/partnerSync';
import { setPartnerSyncForTests, usePartner } from '../state/partner';
import { useSettings } from '../state/settings';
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

  it('uses the partner’s name once it is known', async () => {
    usePartner.setState({ paired: true, myLastDay: '2026-10-13', partnerLastDay: DAY, partnerName: 'dana' });
    await render(<StreakCard today={DAY} />);
    expect(screen.getByTestId('streak-together-status')).toHaveTextContent('dana is done; your turn!');
    expect(screen.getByTestId('streak-avatar-partner')).toHaveTextContent('D');
    expect(screen.getByTestId('streak-avatar-partner').props.accessibilityLabel).toBe('dana');
  });
});

describe('StreakCard nudges', () => {
  const sync = (over: Partial<PartnerSync> = {}) =>
    ({ sendNudge: jest.fn(async () => ({ ok: true })), dismissNudge: jest.fn(async () => undefined), ...over }) as unknown as PartnerSync;

  beforeEach(async () => {
    usePartner.setState(initialPartner, true);
    useStreak.setState(initialStreak, true);
    useSettings.setState({ location: null });
    await setLanguage('en');
  });
  afterEach(() => setPartnerSyncForTests(undefined));

  it('offers no nudge when not paired', async () => {
    await render(<StreakCard today={DAY} />);
    expect(screen.queryByTestId('streak-nudge-send')).toBeNull();
  });

  it('sends a preset nudge when my partner has not done today', async () => {
    const s = sync();
    setPartnerSyncForTests(s);
    usePartner.setState({ paired: true });
    await render(<StreakCard today={DAY} />);
    await fireEvent.press(screen.getByTestId('streak-nudge-thinking'));
    expect(s.sendNudge).toHaveBeenCalledWith('thinking');
  });

  it('shows "sent" instead of the buttons after today’s nudge', async () => {
    usePartner.setState({ paired: true, lastNudgeDay: DAY });
    await render(<StreakCard today={DAY} />);
    expect(screen.queryByTestId('streak-nudge-cheer')).toBeNull();
    expect(screen.getByText('Nudge sent 💛')).toBeTruthy();
  });

  it('shows no send buttons once my partner is done', async () => {
    usePartner.setState({ paired: true, partnerLastDay: DAY });
    await render(<StreakCard today={DAY} />);
    expect(screen.queryByTestId('streak-nudge-send')).toBeNull();
  });

  it('shows no send buttons or received nudge when nudges are off', async () => {
    usePartner.setState({ paired: true, nudgesEnabled: false, nudge: { id: 'n1', kind: 'cheer', day: DAY } });
    await render(<StreakCard today={DAY} />);
    expect(screen.queryByTestId('streak-nudge-send')).toBeNull();
    expect(screen.queryByTestId('streak-nudge-received')).toBeNull();
  });

  it('shows a received nudge and dismisses it', async () => {
    const s = sync();
    setPartnerSyncForTests(s);
    usePartner.setState({ paired: true, nudge: { id: 'n1', kind: 'together', day: DAY } });
    await render(<StreakCard today={DAY} />);
    expect(screen.getByTestId('streak-nudge-message')).toHaveTextContent('Let’s do today’s mitzvah together');
    expect(screen.getByText('A note from your partner')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('streak-nudge-dismiss'));
    expect(s.dismissNudge).toHaveBeenCalledWith('n1');
    expect(screen.queryByTestId('streak-nudge-received')).toBeNull();
  });

  it('names the partner on a received nudge', async () => {
    setPartnerSyncForTests(sync());
    usePartner.setState({ paired: true, partnerName: 'Dana', nudge: { id: 'n1', kind: 'cheer', day: DAY } });
    await render(<StreakCard today={DAY} />);
    expect(screen.getByText('Dana is cheering you on')).toBeTruthy();
  });

  it('hides a received nudge and the buttons during Shabbat', async () => {
    jest.useFakeTimers({ now: new Date('2026-11-07T09:00:00Z'), doNotFake: ['setImmediate', 'nextTick'] });
    useSettings.setState({
      location: { name: 'Jerusalem', latitude: 31.778, longitude: 35.235, timeZone: 'Asia/Jerusalem', israel: true },
    });
    usePartner.setState({ paired: true, nudge: { id: 'n1', kind: 'cheer', day: DAY } });
    await render(<StreakCard today={DAY} />);
    expect(screen.queryByTestId('streak-nudge-received')).toBeNull();
    expect(screen.queryByTestId('streak-nudge-send')).toBeNull();
    jest.useRealTimers();
  });
});
