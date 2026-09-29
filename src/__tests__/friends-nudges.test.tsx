import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import FriendsScreen from '../../app/friends';
import { setLanguage } from '../i18n';
import type { FriendNudgesService } from '../services/friendNudges';
import type { Friend, FriendsService } from '../services/friends';
import { setFriendNudgesServiceForTests, useFriendNudges } from '../state/friendNudges';
import { setFriendsServiceForTests, useFriends } from '../state/friends';
import { useProfile } from '../state/profile';
import * as restGuard from '../state/restGuard';

void [Pressable, ScrollView, Text, TextInput, View];

const SHIRA: Friend = { id: 'user-a', name: 'Shira', since: '2026-09-01T00:00:00Z' };
const TODAY = new Date().toISOString().slice(0, 10);

function mocks(pulled: Awaited<ReturnType<FriendNudgesService['pull']>> = []) {
  setFriendsServiceForTests({
    createInvite: jest.fn(),
    redeemInvite: jest.fn(),
    list: jest.fn(async () => ({ ok: true as const, value: [SHIRA] })),
    remove: jest.fn(),
  } as unknown as FriendsService);
  const nudges = {
    send: jest.fn(async () => ({ ok: true as const })),
    pull: jest.fn(async () => pulled),
    sentToday: jest.fn(async () => [] as string[]),
  } satisfies FriendNudgesService;
  setFriendNudgesServiceForTests(nudges);
  return nudges;
}

describe('FriendsScreen nudges', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useFriends.setState({ friends: [], progress: {} });
    useFriendNudges.setState({ sent: {}, incoming: [], seen: [] });
    useProfile.setState({ name: 'Avi' });
    await setLanguage('en');
  });

  afterEach(() => {
    setFriendsServiceForTests(undefined);
    setFriendNudgesServiceForTests(undefined);
    jest.restoreAllMocks();
  });

  it('sends a preset nudge once per friend per day', async () => {
    const nudges = mocks();
    await render(<FriendsScreen />);
    await screen.findByTestId('friend-nudge-user-a');
    await fireEvent.press(screen.getByTestId('friend-nudge-user-a'));
    await fireEvent.press(screen.getByTestId('friend-nudge-cheer-user-a'));
    await waitFor(() => expect(screen.getByTestId('friend-nudge-sent-user-a')).toBeTruthy());
    expect(nudges.send).toHaveBeenCalledWith('user-a', 'cheer');
    expect(screen.queryByTestId('friend-nudge-user-a')).toBeNull();
  });

  it('shows a received nudge with the sender’s name and dismisses it', async () => {
    mocks([{ id: 'c1', sender: 'user-a', kind: 'thinking', day: TODAY, createdAt: `${TODAY}T08:00:00Z` }]);
    await render(<FriendsScreen />);
    const card = await screen.findByTestId('friend-nudge-received-c1');
    expect(card).toHaveTextContent(/Shira is cheering you on/);
    expect(card).toHaveTextContent(/Thinking of you/);
    await fireEvent.press(screen.getByTestId('friend-nudge-dismiss-c1'));
    expect(screen.queryByTestId('friend-nudge-received-c1')).toBeNull();
    expect(useFriendNudges.getState().seen).toContain('c1');
  });

  it('shows no nudge controls or received nudges in a rest window', async () => {
    jest.spyOn(restGuard, 'isRestNow').mockReturnValue(true);
    useFriendNudges.setState({
      incoming: [{ id: 'c1', sender: 'user-a', kind: 'cheer', day: TODAY, createdAt: `${TODAY}T08:00:00Z` }],
    });
    mocks();
    await render(<FriendsScreen />);
    await screen.findByTestId('friend-user-a');
    expect(screen.queryByTestId('friend-nudge-user-a')).toBeNull();
    expect(screen.queryByTestId('friend-nudge-received-c1')).toBeNull();
  });
});
