import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Location from 'expo-location';

import OnboardingScreen from '../../app/onboarding';
import { setLanguage } from '../i18n';
import { defaultPrefs } from '../lib/notifications';
import { useNotificationPrefs } from '../state/notifications';
import { useSettings, type Location as SavedLocation } from '../state/settings';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));

const mockLocation = jest.mocked(Location);
const JERUSALEM = { latitude: 31.778, longitude: 35.235 };
const london: SavedLocation = {
  name: 'London',
  latitude: 51.5074,
  longitude: -0.1278,
  timeZone: 'Europe/London',
  israel: false,
};

const initialSettings = useSettings.getState();

const next = async () => fireEvent.press(screen.getByTestId('onboarding-next'));
const onStep = (step: string) => expect(screen.getByTestId(`onboarding-step-${step}`)).toBeTruthy();

async function settle() {
  await act(async () => {});
  await act(async () => {});
}

beforeEach(async () => {
  jest.clearAllMocks();
  useSettings.setState({ ...initialSettings, location: null, onboarded: false, tradition: 'ashkenazi' }, true);
  useNotificationPrefs.setState({ prefs: defaultPrefs() });
  await setLanguage('en');
});

describe('OnboardingScreen', () => {
  it('walks through every step, storing choices and marking onboarded', async () => {
    mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' } as never);
    mockLocation.getLastKnownPositionAsync.mockResolvedValue({ coords: JERUSALEM } as never);
    mockLocation.reverseGeocodeAsync.mockResolvedValue([{ city: 'Jerusalem' }] as never);

    await render(<OnboardingScreen />);
    onStep('welcome');
    expect(screen.getByText('Drawing near, one day at a time')).toBeTruthy();
    expect(screen.queryByTestId('onboarding-back')).toBeNull();
    await next();

    onStep('tradition');
    await fireEvent.press(screen.getByTestId('onboarding-tradition-sephardi'));
    expect(useSettings.getState().tradition).toBe('sephardi');
    await next();

    onStep('location');
    expect(screen.getByTestId('onboarding-next')).toHaveTextContent('Skip for now');
    await fireEvent.press(screen.getByTestId('onboarding-location-device'));
    await settle();
    const saved = useSettings.getState().location;
    // No reverse geocoding unless asked: the coordinates stay on the device.
    expect(mockLocation.reverseGeocodeAsync).not.toHaveBeenCalled();
    expect(saved).toMatchObject({ name: 'My location', ...JERUSALEM, israel: true });
    expect(saved?.timeZone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
    expect(screen.getByText("This sends your coordinates to your phone's map service.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('onboarding-location-lookup'));
    await settle();
    expect(mockLocation.reverseGeocodeAsync).toHaveBeenCalledWith(JERUSALEM);
    expect(useSettings.getState().location?.name).toBe('Jerusalem');
    expect(screen.getByTestId('onboarding-location-name').props.value).toBe('Jerusalem');
    await fireEvent(screen.getByTestId('onboarding-israel'), 'valueChange', false);
    expect(useSettings.getState().location?.israel).toBe(false);
    await next();

    onStep('shabbat');
    expect(screen.getByText(/resets your joint streak/)).toBeTruthy();
    expect(screen.getByTestId('onboarding-next')).toBeDisabled();
    await next();
    onStep('shabbat');
    await fireEvent.press(screen.getByTestId('onboarding-shabbat-understand'));
    expect(screen.getByTestId('onboarding-shabbat-understand')).toBeChecked();
    await next();

    onStep('reminders');
    for (const id of ['shacharit', 'mincha', 'maariv', 'dailyLearning']) {
      expect(screen.getByTestId(`onboarding-reminder-${id}`)).toBeTruthy();
    }
    await fireEvent(screen.getByTestId('onboarding-reminder-mincha'), 'valueChange', false);
    const mincha = useNotificationPrefs.getState().prefs.reminders.find((r) => r.id === 'mincha');
    expect(mincha?.enabled).toBe(false);
    await next();

    onStep('partner');
    expect(screen.getByText('You can also do this later in Settings → Partner.')).toBeTruthy();
    // No sync config in tests: the pairing panel explains it and shows no actions.
    expect(screen.getByTestId('partner-not-configured')).toBeTruthy();
    expect(screen.queryByTestId('partner-invite')).toBeNull();
    await next();

    onStep('done');
    expect(screen.getByTestId('celebration-burst', { includeHiddenElements: true })).toBeTruthy();
    expect(useSettings.getState().onboarded).toBe(false);
    await fireEvent.press(screen.getByTestId('onboarding-start'));
    expect(useSettings.getState().onboarded).toBe(true);
  });

  it('keeps the Shabbat checkbox when going back and forward', async () => {
    await render(<OnboardingScreen />);
    await next();
    await next();
    await next();
    await fireEvent.press(screen.getByTestId('onboarding-shabbat-understand'));
    await fireEvent.press(screen.getByTestId('onboarding-back'));
    onStep('location');
    await next();
    expect(screen.getByTestId('onboarding-next')).not.toBeDisabled();
  });

  it('explains when location permission is refused', async () => {
    mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' } as never);
    await render(<OnboardingScreen />);
    await next();
    await next();
    await fireEvent.press(screen.getByTestId('onboarding-location-device'));
    await settle();
    expect(screen.getByTestId('onboarding-location-status')).toHaveTextContent(/permission wasn't given/);
    expect(useSettings.getState().location).toBeNull();
  });

  it('lets the user rename the place, and keeps the name if the opt-in lookup fails', async () => {
    mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' } as never);
    mockLocation.getLastKnownPositionAsync.mockResolvedValue({ coords: london } as never);
    mockLocation.reverseGeocodeAsync.mockRejectedValue(new Error('offline'));
    await render(<OnboardingScreen />);
    await next();
    await next();
    await fireEvent.press(screen.getByTestId('onboarding-location-device'));
    await settle();
    expect(useSettings.getState().location).toMatchObject({ name: 'My location', israel: false });
    await fireEvent.changeText(screen.getByTestId('onboarding-location-name'), 'Home');
    expect(useSettings.getState().location?.name).toBe('Home');
    await fireEvent.press(screen.getByTestId('onboarding-location-lookup'));
    await settle();
    expect(screen.getByTestId('onboarding-location-status')).toHaveTextContent(/couldn't look up a place name/);
    expect(useSettings.getState().location?.name).toBe('Home');
  });

  it('saves a manual location with the device time zone and Israel defaulted from coordinates', async () => {
    await render(<OnboardingScreen />);
    await next();
    await next();
    await fireEvent.press(screen.getByTestId('onboarding-location-manual'));
    expect(screen.getByTestId('location-timezone').props.value).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
    await fireEvent.changeText(screen.getByTestId('location-name'), 'Jerusalem');
    await fireEvent.changeText(screen.getByTestId('location-latitude'), '31.778');
    await fireEvent.changeText(screen.getByTestId('location-longitude'), '35.235');
    expect(screen.getByTestId('location-israel').props.value).toBe(true);
    await fireEvent.changeText(screen.getByTestId('location-timezone'), 'Asia/Jerusalem');
    await fireEvent.press(screen.getByTestId('location-save'));
    expect(useSettings.getState().location).toMatchObject({
      name: 'Jerusalem',
      timeZone: 'Asia/Jerusalem',
      israel: true,
    });
    expect(screen.getByTestId('onboarding-next')).toHaveTextContent('Next');
  });

  it('shows Hebrew strings when Hebrew is chosen', async () => {
    await render(<OnboardingScreen />);
    await fireEvent.press(screen.getByTestId('onboarding-language-he'));
    expect(useSettings.getState().language).toBe('he');
    expect(screen.getByText('מתקרבים, יום אחר יום')).toBeTruthy();
  });
});
