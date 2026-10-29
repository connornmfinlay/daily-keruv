import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';

import FriendsScreen from '../../app/friends';
import PartnerScreen from '../../app/partner';
import { setLanguage } from '../i18n';
import type { Friend, FriendsService } from '../services/friends';
import { setFriendsServiceForTests, useFriends } from '../state/friends';
import { setPartnerSyncForTests } from '../state/partner';
import { setProfileClientForTests, useProfile } from '../state/profile';

// Touch lazily-exported RN components at file load, outside the per-test timeout.
void [Pressable, ScrollView, Text, TextInput, View];

const SHIRA: Friend = { id: 'user-a', name: 'Shira', since: '2026-09-01T00:00:00Z' };
const UNNAMED: Friend = { id: 'user-x', name: null, since: '2026-09-02T00:00:00Z' };

/** A mocked friends service (no Supabase). */
function mockService(overrides: Partial<FriendsService> = {}, list: Friend[] = [SHIRA, UNNAMED]) {
  let current = [...list];
  const s: jest.Mocked<FriendsService> = {
    createInvite: jest.fn(async () => ({ ok: true as const, value: 'K7M2QX' })),
    redeemInvite: jest.fn(async () => {
      current = [...current, { id: 'user-n', name: 'Noa', since: '2026-09-29T00:00:00Z' }];
      return { ok: true as const, value: 'user-n' };
    }),
    list: jest.fn(async () => ({ ok: true as const, value: current })),
    remove: jest.fn(async (id: string) => {
      current = current.filter((f) => f.id !== id);
      return { ok: true as const, value: null };
    }),
    ...(overrides as object),
  } as unknown as jest.Mocked<FriendsService>;
  setFriendsServiceForTests(s);
  return s;
}

describe('FriendsScreen', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useFriends.setState({ friends: [] });
    useProfile.setState({ name: 'Avi' });
    await setLanguage('en');
  });

  afterEach(() => {
    setFriendsServiceForTests(undefined);
    setProfileClientForTests(undefined);
    jest.restoreAllMocks();
  });

  it('explains that sync is not configured', async () => {
    setFriendsServiceForTests(null);
    await render(<FriendsScreen />);
    expect(screen.getByTestId('friends-not-configured')).toHaveTextContent(/EXPO_PUBLIC_SUPABASE_URL/);
    expect(screen.queryByTestId('friends-show-code')).toBeNull();
  });

  it('explains what friends can see and lists friends by name, cached on-device', async () => {
    const s = mockService();
    await render(<FriendsScreen />);
    expect(screen.getByText(/notes you choose to share with them, your streak and level/)).toBeTruthy();
    expect(s.list).toHaveBeenCalled();
    expect(screen.getByTestId('friend-user-a')).toHaveTextContent(/Shira/);
    expect(screen.getByTestId('friend-user-x')).toHaveTextContent(/no name yet/);
    expect(useFriends.getState().friends).toHaveLength(2);
  });

  it('keeps the cached list when the refresh fails', async () => {
    useFriends.setState({ friends: [SHIRA] });
    mockService({ list: jest.fn(async () => ({ ok: false as const, error: 'rest' as const })) });
    await render(<FriendsScreen />);
    expect(screen.getByTestId('friend-user-a')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('friends-refresh'));
    expect(screen.getByTestId('friends-error')).toHaveTextContent(/paused on Shabbat/);
  });

  it('shows the empty state', async () => {
    mockService({}, []);
    await render(<FriendsScreen />);
    expect(screen.getByTestId('friends-empty')).toBeTruthy();
  });

  it('shows my code and shares it', async () => {
    const s = mockService();
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await render(<FriendsScreen />);
    await fireEvent.press(screen.getByTestId('friends-show-code'));
    expect(s.createInvite).toHaveBeenCalled();
    expect(screen.getByTestId('friends-code')).toHaveTextContent('K7M2QX');
    await fireEvent.press(screen.getByTestId('friends-share'));
    expect(share).toHaveBeenCalledWith({ message: expect.stringContaining('K7M2QX') });
  });

  it('adds a friend with their code and refreshes the list', async () => {
    const s = mockService();
    await render(<FriendsScreen />);
    await fireEvent.press(screen.getByTestId('friends-have-code'));
    expect(screen.getByTestId('friends-join')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('friends-code-input'), 'k7m2qx');
    await fireEvent.press(screen.getByTestId('friends-join'));
    expect(s.redeemInvite).toHaveBeenCalledWith('k7m2qx');
    expect(screen.getByTestId('friends-added')).toBeTruthy();
    expect(screen.getByTestId('friend-user-n')).toHaveTextContent(/Noa/);
  });

  it('shows a friendly message when a code is rejected', async () => {
    mockService({ redeemInvite: jest.fn(async () => ({ ok: false as const, error: 'self' as const })) });
    await render(<FriendsScreen />);
    await fireEvent.press(screen.getByTestId('friends-have-code'));
    await fireEvent.changeText(screen.getByTestId('friends-code-input'), 'K7M2QX');
    await fireEvent.press(screen.getByTestId('friends-join'));
    expect(screen.getByTestId('friends-error')).toHaveTextContent(/your own code/);
    expect(screen.queryByTestId('friends-added')).toBeNull();
  });

  it('removes a friend only after confirming', async () => {
    const s = mockService();
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<FriendsScreen />);
    await fireEvent.press(screen.getByTestId('friend-remove-user-a'));
    expect(alert).toHaveBeenCalledWith('Remove this friend?', expect.stringContaining('Shira'), expect.any(Array));
    expect(s.remove).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] ?? [];
    await act(async () => buttons.find((b) => b.style === 'destructive')?.onPress?.());
    expect(s.remove).toHaveBeenCalledWith('user-a');
    expect(screen.queryByTestId('friend-user-a')).toBeNull();
    expect(useFriends.getState().friends.map((f) => f.id)).toEqual(['user-x']);
  });

  it('asks for this user’s name first', async () => {
    setProfileClientForTests(null);
    useProfile.setState({ name: '' });
    mockService();
    await render(<FriendsScreen />);
    expect(screen.getByTestId('friends-name-first')).toBeTruthy();
    expect(screen.queryByTestId('friends-show-code')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('display-name-input'), 'Avi');
    await fireEvent.press(screen.getByTestId('display-name-save'));
    expect(screen.getByTestId('friends-show-code')).toBeTruthy();
  });

  it('renders in Hebrew', async () => {
    mockService();
    await setLanguage('he');
    await render(<FriendsScreen />);
    expect(screen.getByText('הצגת הקוד שלי')).toBeTruthy();
  });

  it('is reachable from the partner screen', async () => {
    setPartnerSyncForTests(null);
    await render(<PartnerScreen />);
    expect(screen.getByTestId('open-friends')).toBeTruthy();
    setPartnerSyncForTests(undefined);
  });
});
