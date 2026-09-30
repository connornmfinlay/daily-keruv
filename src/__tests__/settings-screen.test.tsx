import { fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';

import SettingsScreen from '../../app/settings';
import { setLanguage } from '../i18n';
import { setProfileClientForTests, useProfile } from '../state/profile';
import { useSettings } from '../state/settings';

// RN exports components as lazy getters, so the first render pays their cold-cache
// require/transform cost (4-8 s). Touch them at file load, outside the per-test timeout.
void [Pressable, ScrollView, Switch, Text, TextInput, View];

jest.setTimeout(30000);

const initial = useSettings.getState();

describe('SettingsScreen', () => {
  // Reset before (not after) each test so no mounted screen sees the update.
  beforeEach(async () => {
    useSettings.setState(initial, true);
    await setLanguage('en');
  });

  it('saves “Your name” on this device, typed right to left in Hebrew', async () => {
    setProfileClientForTests(null);
    useProfile.setState({ name: '' });
    await render(<SettingsScreen />);
    await fireEvent.changeText(screen.getByTestId('display-name-input'), ' Avi ');
    await fireEvent.press(screen.getByTestId('display-name-save'));
    expect(useProfile.getState().name).toBe('Avi');
    await setLanguage('he');
    await render(<SettingsScreen />);
    expect(screen.getByTestId('display-name-input').props.style).toMatchObject({ writingDirection: 'rtl' });
    setProfileClientForTests(undefined);
  });

  it('updates theme and tradition in the store', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('theme-dark'));
    await fireEvent.press(screen.getByTestId('tradition-sephardi'));
    expect(useSettings.getState().themePref).toBe('dark');
    expect(useSettings.getState().tradition).toBe('sephardi');
  });

  it('switches the compass mode, with an explanation and a note to ask a rabbi', async () => {
    await render(<SettingsScreen />);
    expect(useSettings.getState().compassMode).toBe('greatCircle');
    expect(screen.getByText(/ask your rabbi/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('compass-mode-rhumb'));
    expect(useSettings.getState().compassMode).toBe('rhumb');
  });

  it('links to the text & reading and about screens', async () => {
    await render(<SettingsScreen />);
    expect(screen.getByTestId('open-text-style')).toHaveTextContent(/Text & reading/);
    expect(screen.getByTestId('open-about')).toHaveTextContent(/About & credits/);
    expect(screen.getByTestId('open-partner')).toHaveTextContent(/Partner/);
  });

  it('switches language via the store', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('language-he'));
    expect(useSettings.getState().language).toBe('he');
    expect(screen.getByText('מיקום')).toBeTruthy();
  });

  it('shows a validation error for bad input', async () => {
    await render(<SettingsScreen />);
    await fireEvent.changeText(screen.getByTestId('location-name'), 'Jerusalem');
    await fireEvent.changeText(screen.getByTestId('location-latitude'), '200');
    await fireEvent.press(screen.getByTestId('location-save'));
    expect(screen.getByTestId('location-status')).toHaveTextContent(
      'Latitude must be a number between -90 and 90.',
    );
    expect(useSettings.getState().location).toBeNull();
  });

  it('saves a valid manual location', async () => {
    await render(<SettingsScreen />);
    await fireEvent.changeText(screen.getByTestId('location-name'), 'Jerusalem');
    await fireEvent.changeText(screen.getByTestId('location-latitude'), '31.778');
    await fireEvent.changeText(screen.getByTestId('location-longitude'), '35.235');
    await fireEvent.changeText(screen.getByTestId('location-timezone'), 'Asia/Jerusalem');
    await fireEvent(screen.getByTestId('location-israel'), 'valueChange', true);
    await fireEvent.press(screen.getByTestId('location-save'));
    expect(useSettings.getState().location).toEqual({
      name: 'Jerusalem',
      latitude: 31.778,
      longitude: 35.235,
      timeZone: 'Asia/Jerusalem',
      israel: true,
    });
    expect(screen.getByTestId('location-current')).toHaveTextContent('Current: Jerusalem');
  });
});
