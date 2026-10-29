import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';

import PartnerScreen from '../../app/partner';
import { setLanguage } from '../i18n';
import type { PartnerSync } from '../services/partnerSync';
import { setPartnerSyncForTests, usePartner } from '../state/partner';
import { setProfileClientForTests, useProfile } from '../state/profile';

// Touch lazily-exported RN components at file load, outside the per-test timeout.
void [Pressable, ScrollView, Text, TextInput, View];

const initialPartner = usePartner.getState();

/** A mocked sync service (no Supabase). */
function mockSync(overrides: Partial<PartnerSync> = {}) {
  const sync: jest.Mocked<PartnerSync> = {
    record: jest.fn(async () => {}),
    syncNow: jest.fn(async () => 'unpaired' as const),
    createInvite: jest.fn(async () => ({ ok: true as const, value: 'K7M2QX' })),
    redeemInvite: jest.fn(async () => {
      usePartner.getState().applyInfo({ paired: true, syncedAt: '2026-10-14T09:00:00.000Z' });
      return { ok: true as const, value: null };
    }),
    unlink: jest.fn(async () => {
      usePartner.getState().applyInfo({ paired: false });
      return { ok: true as const, value: null };
    }),
    ...(overrides as object),
  } as unknown as jest.Mocked<PartnerSync>;
  setPartnerSyncForTests(sync);
  return sync;
}

describe('PartnerScreen', () => {
  beforeEach(async () => {
    usePartner.setState(initialPartner, true);
    useProfile.setState({ name: 'Avi' });
    await setLanguage('en');
  });

  afterEach(() => {
    setPartnerSyncForTests(undefined);
    setProfileClientForTests(undefined);
    jest.restoreAllMocks();
  });

  it('explains that sync is not configured and hides the actions', async () => {
    setPartnerSyncForTests(null);
    await render(<PartnerScreen />);
    expect(screen.getByTestId('partner-not-configured')).toHaveTextContent(/EXPO_PUBLIC_SUPABASE_URL/);
    expect(screen.queryByTestId('partner-invite')).toBeNull();
    expect(screen.queryByTestId('partner-have-code')).toBeNull();
  });

  it('invites: shows the code large and shares it with the system share sheet', async () => {
    const sync = mockSync();
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await render(<PartnerScreen />);
    expect(sync.syncNow).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('partner-invite'));
    expect(sync.createInvite).toHaveBeenCalled();
    expect(screen.getByTestId('partner-code')).toHaveTextContent('K7M2QX');
    await fireEvent.press(screen.getByTestId('partner-share'));
    expect(share).toHaveBeenCalledWith({ message: expect.stringContaining('K7M2QX') });
  });

  it('shows an invite error', async () => {
    mockSync({ createInvite: jest.fn(async () => ({ ok: false as const, error: 'error' as const })) });
    await render(<PartnerScreen />);
    await fireEvent.press(screen.getByTestId('partner-invite'));
    expect(screen.queryByTestId('partner-code')).toBeNull();
    expect(screen.getByTestId('partner-error')).toHaveTextContent(/Couldn’t reach the server/);
  });

  it('redeems a code and shows the linked state', async () => {
    const sync = mockSync();
    await render(<PartnerScreen />);
    await fireEvent.press(screen.getByTestId('partner-have-code'));
    expect(screen.getByTestId('partner-join')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('partner-code-input'), 'k7m2qx');
    await fireEvent.press(screen.getByTestId('partner-join'));
    expect(sync.redeemInvite).toHaveBeenCalledWith('k7m2qx');
    expect(screen.getByTestId('partner-linked')).toHaveTextContent(/You’re linked!/);
    expect(screen.getByTestId('partner-last-synced')).toHaveTextContent(/Last synced: .*2026/);
  });

  it('shows why a code was rejected', async () => {
    mockSync({ redeemInvite: jest.fn(async () => ({ ok: false as const, error: 'invalid' as const })) });
    await render(<PartnerScreen />);
    await fireEvent.press(screen.getByTestId('partner-have-code'));
    await fireEvent.changeText(screen.getByTestId('partner-code-input'), 'ZZZZZZ');
    await fireEvent.press(screen.getByTestId('partner-join'));
    expect(screen.getByTestId('partner-error')).toHaveTextContent(/isn’t valid or has expired/);
    expect(screen.queryByTestId('partner-linked')).toBeNull();
  });

  it('unlinks only after confirming', async () => {
    usePartner.setState({ paired: true, syncedAt: null });
    const sync = mockSync({ syncNow: jest.fn(async () => 'synced' as const) });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<PartnerScreen />);
    expect(screen.getByTestId('partner-last-synced')).toHaveTextContent('Not synced yet');
    await fireEvent.press(screen.getByTestId('partner-unlink'));
    expect(alert).toHaveBeenCalledWith('Unlink partner?', expect.any(String), expect.any(Array));
    expect(sync.unlink).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] ?? [];
    await act(async () => buttons.find((b) => b.style === 'destructive')?.onPress?.());
    expect(sync.unlink).toHaveBeenCalled();
    expect(screen.getByTestId('partner-invite')).toBeTruthy();
  });

  it('turns partner nudges off and on from the linked view', async () => {
    usePartner.setState({ paired: true });
    mockSync();
    await render(<PartnerScreen />);
    const toggle = screen.getByTestId('partner-nudges-toggle');
    expect(toggle.props.value).toBe(true);
    await fireEvent(toggle, 'valueChange', false);
    expect(usePartner.getState().nudgesEnabled).toBe(false);
    expect(usePartner.getState().nudge).toBeNull();
  });

  it('asks for this user’s name before pairing, then shows the invite options', async () => {
    setProfileClientForTests(null);
    useProfile.setState({ name: '' });
    mockSync();
    await render(<PartnerScreen />);
    expect(screen.getByTestId('partner-name-first')).toBeTruthy();
    expect(screen.queryByTestId('partner-invite')).toBeNull();
    expect(screen.getByTestId('display-name-save')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('display-name-input'), '  Avi ');
    await fireEvent.press(screen.getByTestId('display-name-save'));
    expect(useProfile.getState().name).toBe('Avi');
    expect(screen.getByTestId('partner-invite')).toBeTruthy();
  });

  it('names the partner when linked, and falls back to “your partner”', async () => {
    mockSync();
    usePartner.getState().applyInfo({ paired: true });
    const { unmount } = await render(<PartnerScreen />);
    expect(screen.getByTestId('partner-linked')).toHaveTextContent(/linked with your partner/);
    await unmount();
    usePartner.getState().applyInfo({ partnerName: 'Dana' });
    await render(<PartnerScreen />);
    expect(screen.getByTestId('partner-linked')).toHaveTextContent(/linked with Dana\./);
  });

  it('renders in Hebrew', async () => {
    mockSync();
    await setLanguage('he');
    await render(<PartnerScreen />);
    expect(screen.getByText('יש לי קוד')).toBeTruthy();
  });
});
