import { act, render, screen } from '@testing-library/react-native';

import RootLayout from '../../app/_layout';
import { useSettings } from '../state/settings';

// A tiny stand-in for expo-router's Stack: Protected renders its screens only when its guard
// holds, and each Screen renders its route name, so the test sees which routes are reachable.
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  function Stack({ children }: { children: unknown }) {
    return children;
  }
  function Protected({ guard, children }: { guard: boolean; children: unknown }) {
    return guard ? children : null;
  }
  function Screen({ name }: { name: string }) {
    return <Text>{`route:${name}`}</Text>;
  }
  Stack.Protected = Protected;
  Stack.Screen = Screen;
  return { Stack };
});

// The layout's lifecycle hooks are covered elsewhere; keep them inert here.
jest.mock('../state/useAppLifecycle', () => ({ useAppLifecycle: () => null }));
jest.mock('../state/useReminderScheduler', () => ({ useReminderScheduler: () => {} }));

const initial = useSettings.getState();

beforeEach(() => {
  useSettings.setState({ ...initial, onboarded: false, location: null }, true);
});

describe('RootLayout onboarding gate', () => {
  it('skips onboarding for already-onboarded users', async () => {
    useSettings.setState({ onboarded: true });
    await render(<RootLayout />);
    expect(screen.getByText('route:(tabs)')).toBeTruthy();
    expect(screen.getByText('route:settings')).toBeTruthy();
    expect(screen.queryByText('route:onboarding')).toBeNull();
  });

  it('shows only onboarding for new users, then the tabs once finished', async () => {
    await render(<RootLayout />);
    expect(screen.getByText('route:onboarding')).toBeTruthy();
    expect(screen.queryByText('route:(tabs)')).toBeNull();
    expect(screen.queryByText('route:kavanah/[lessonId]')).toBeNull();
    await act(async () => useSettings.getState().setOnboarded(true));
    expect(screen.getByText('route:(tabs)')).toBeTruthy();
    expect(screen.queryByText('route:onboarding')).toBeNull();
  });
});
