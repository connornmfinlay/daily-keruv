import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import FriendsScreen from '../../app/friends';
import { setLanguage } from '../i18n';
import type { Friend, FriendsService } from '../services/friends';
import type { FriendProgress, ProgressShareService } from '../services/progressShare';
import { setFriendsServiceForTests, useFriends } from '../state/friends';
import { useProfile } from '../state/profile';
import { setProgressShareServiceForTests } from '../state/progressShare';
import { useSettings } from '../state/settings';

// Touch lazily-exported RN components at file load, outside the per-test timeout.
void [Pressable, ScrollView, Text, TextInput, View];

const SHIRA: Friend = { id: 'user-a', name: 'Shira', since: '2026-09-01T00:00:00Z' };
const UNNAMED: Friend = { id: 'user-x', name: null, since: '2026-09-02T00:00:00Z' };

function mockFriends(list: Friend[]) {
  let current = [...list];
  const s = {
    createInvite: jest.fn(),
    redeemInvite: jest.fn(async () => {
      current = [SHIRA];
      return { ok: true as const, value: 'user-a' };
    }),
    list: jest.fn(async () => ({ ok: true as const, value: current })),
    remove: jest.fn(),
  } as unknown as jest.Mocked<FriendsService>;
  setFriendsServiceForTests(s);
  return s;
}

function mockProgress(status: 'ok' | 'rest' = 'ok') {
  const s = {
    push: jest.fn(async () => 'ok' as const),
    remove: jest.fn(async () => 'ok' as const),
    pull: jest.fn(async () => {
      const value: Record<string, FriendProgress> =
        status === 'ok'
          ? { 'user-a': { streak: 12, level: 3, xp: 500, shabbatot: 4, updatedAt: '2026-09-28T10:00:00Z' } }
          : {};
      return { status, value };
    }),
  } satisfies ProgressShareService;
  setProgressShareServiceForTests(s);
  return s;
}

describe('FriendsScreen progress sharing', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useFriends.setState({ friends: [], progress: {} });
    useProfile.setState({ name: 'Avi' });
    useSettings.setState({ shareProgress: true });
    await setLanguage('en');
  });

  afterEach(() => {
    setFriendsServiceForTests(undefined);
    setProgressShareServiceForTests(undefined);
    jest.restoreAllMocks();
  });

  it('shows each friend’s streak, level and ring, cached for offline', async () => {
    mockFriends([SHIRA, UNNAMED]);
    const p = mockProgress();
    await render(<FriendsScreen />);
    expect(p.pull).toHaveBeenCalledWith(['user-a', 'user-x']);
    expect(screen.getByTestId('friend-progress-user-a')).toHaveTextContent(/12.*Level 3/);
    expect(screen.getByTestId('friend-ring-user-a')).toBeTruthy();
    expect(screen.queryByTestId('friend-progress-user-x')).toBeNull();
    expect(useFriends.getState().progress['user-a'].streak).toBe(12);
  });

  it('keeps cached progress when the pull fails', async () => {
    useFriends.setState({
      friends: [SHIRA],
      progress: { 'user-a': { streak: 7, level: 2, xp: 100, shabbatot: 1, updatedAt: '2026-09-27T00:00:00Z' } },
    });
    mockFriends([SHIRA]);
    mockProgress('rest');
    await render(<FriendsScreen />);
    expect(screen.getByTestId('friend-progress-user-a')).toHaveTextContent(/7/);
  });

  it('explains sharing after the first friend and lets you turn it off, deleting the row', async () => {
    mockFriends([]);
    const p = mockProgress();
    await render(<FriendsScreen />);
    expect(screen.queryByTestId('friends-share-first')).toBeNull();
    await fireEvent.press(screen.getByTestId('friends-have-code'));
    await fireEvent.changeText(screen.getByTestId('friends-code-input'), 'K7M2QX');
    await fireEvent.press(screen.getByTestId('friends-join'));
    expect(screen.getByTestId('friends-share-first')).toBeTruthy();
    await fireEvent(screen.getByTestId('share-progress-switch'), 'valueChange', false);
    expect(useSettings.getState().shareProgress).toBe(false);
    expect(p.remove).toHaveBeenCalled();
  });
});
