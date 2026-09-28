import { act, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';

import CompassScreen from '../../app/compass';
import { setLanguage } from '../i18n';
import { getNextPrayer } from '../lib/calendar';
import { bearingToJerusalem } from '../lib/jerusalem';
import { XP_RULES } from '../lib/progress';
import { useProgress } from '../state/progress';
import { useSettings, type Location as SavedLocation } from '../state/settings';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
}));

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  watchHeadingAsync: jest.fn(),
}));

const mockLocation = jest.mocked(Location);
const impact = jest.mocked(Haptics.impactAsync);

const LONDON = { latitude: 51.5074, longitude: -0.1278 };
const newYork: SavedLocation = {
  name: 'New York',
  latitude: 40.7128,
  longitude: -74.006,
  timeZone: 'America/New_York',
  israel: false,
};

type HeadingCb = (h: { trueHeading: number; magHeading: number; accuracy: number }) => void;
let emitHeading: HeadingCb;
const remove = jest.fn();

const initial = useSettings.getState();
const initialProgressStore = useProgress.getState();

function grantDevice(coords: typeof LONDON | null) {
  mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' } as never);
  mockLocation.getLastKnownPositionAsync.mockResolvedValue(coords ? ({ coords } as never) : null);
}

async function renderScreen() {
  await render(<CompassScreen />);
  // Let the permission and position promises settle and the heading watch start.
  await act(async () => {});
  await act(async () => {});
}

const heading = async (trueHeading: number, accuracy = 3, magHeading = trueHeading) =>
  act(() => emitHeading({ trueHeading, magHeading, accuracy }));

describe('CompassScreen', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    useSettings.setState({ ...initial, location: null, compassMode: 'greatCircle' }, true);
    mockLocation.watchHeadingAsync.mockImplementation(async (cb) => {
      emitHeading = cb as HeadingCb;
      return { remove };
    });
    await setLanguage('en');
  });

  it('points to Jerusalem from the device location and glows with one haptic when facing', async () => {
    grantDevice(LONDON);
    await renderScreen();
    const bearing = bearingToJerusalem(LONDON, 'greatCircle');

    expect(screen.getByText(`Jerusalem is at ${Math.round(bearing)}°`)).toBeTruthy();
    expect(screen.getByTestId('compass-distance').props.children).toMatch(/^3\d{3} km to Jerusalem$/);
    expect(screen.getByText('Mode: Shortest path (great circle)')).toBeTruthy();
    expect(screen.getByText('Using your current location')).toBeTruthy();

    await heading(bearing - 40);
    expect(screen.getByText('Turn right 40°')).toBeTruthy();
    expect(screen.queryByTestId('compass-glow')).toBeNull();

    await heading(bearing + 2);
    expect(screen.getByText("You're facing Jerusalem")).toBeTruthy();
    expect(screen.getByTestId('compass-glow')).toBeTruthy();
    expect(impact).toHaveBeenCalledTimes(1);

    // Jitter inside the exit zone keeps the glow without another haptic.
    await heading(bearing + 7);
    await heading(bearing - 3);
    expect(screen.getByTestId('compass-glow')).toBeTruthy();
    expect(impact).toHaveBeenCalledTimes(1);

    // Leave and re-enter: one more haptic.
    await heading(bearing + 30);
    expect(screen.queryByTestId('compass-glow')).toBeNull();
    expect(screen.getByText('Turn left 30°')).toBeTruthy();
    await heading(bearing);
    expect(impact).toHaveBeenCalledTimes(2);
  });

  it('shows a calibration hint when accuracy is low', async () => {
    grantDevice(LONDON);
    await renderScreen();
    await heading(10, 1);
    expect(screen.getByTestId('compass-calibrate')).toBeTruthy();
    await heading(10, 3);
    expect(screen.queryByTestId('compass-calibrate')).toBeNull();
  });

  it('falls back to magnetic heading with a notice', async () => {
    grantDevice(LONDON);
    await renderScreen();
    await heading(-1, 3, 120);
    expect(screen.getByTestId('compass-magnetic')).toBeTruthy();
    expect(screen.getByTestId('compass-status').props.children).not.toBe('Waiting for the compass…');
  });

  it('uses the saved location and rhumb mode when permission is denied', async () => {
    mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' } as never);
    useSettings.setState({ location: newYork, compassMode: 'rhumb' });
    await renderScreen();
    expect(mockLocation.getLastKnownPositionAsync).not.toHaveBeenCalled();
    expect(screen.getByText('Using your saved location: New York')).toBeTruthy();
    expect(screen.getByText('Mode: Constant direction ("mizrach")')).toBeTruthy();
    const bearing = bearingToJerusalem(newYork, 'rhumb');
    expect(screen.getByText(`Jerusalem is at ${Math.round(bearing)}°`)).toBeTruthy();
    expect(screen.getByText('Waiting for the compass…')).toBeTruthy();
  });

  it('awards compass XP once when facing Jerusalem within 15 minutes before a prayer', async () => {
    const next = getNextPrayer(new Date('2026-09-28T12:00:00Z'), newYork);
    if (!next) throw new Error('no prayer');
    jest.useFakeTimers({
      now: new Date(next.startsAt.getTime() - 10 * 60_000),
      doNotFake: ['queueMicrotask', 'nextTick', 'setImmediate'],
    });
    try {
      useProgress.setState(initialProgressStore, true);
      mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' } as never);
      useSettings.setState({ location: newYork });
      await renderScreen();
      const bearing = bearingToJerusalem(newYork, 'greatCircle');
      await heading(bearing);
      await heading(bearing + 30);
      await heading(bearing);
      const p = useProgress.getState().progress;
      expect(p.xp).toBe(XP_RULES.compassUsedBeforePrayer);
      expect(p.counts.compassUses).toBe(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it('gives no compass XP well before a prayer', async () => {
    const next = getNextPrayer(new Date('2026-09-28T12:00:00Z'), newYork);
    if (!next) throw new Error('no prayer');
    jest.useFakeTimers({
      now: new Date(next.startsAt.getTime() - 60 * 60_000),
      doNotFake: ['queueMicrotask', 'nextTick', 'setImmediate'],
    });
    try {
      useProgress.setState(initialProgressStore, true);
      mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' } as never);
      useSettings.setState({ location: newYork });
      await renderScreen();
      await heading(bearingToJerusalem(newYork, 'greatCircle'));
      expect(screen.getByText("You're facing Jerusalem")).toBeTruthy();
      expect(useProgress.getState().progress.xp).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it('asks for a location when there is none', async () => {
    mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' } as never);
    await renderScreen();
    expect(screen.getByTestId('compass-no-location')).toBeTruthy();
    expect(screen.getByTestId('compass-open-settings')).toBeTruthy();
  });

  it('stops watching the heading on unmount', async () => {
    grantDevice(LONDON);
    await render(<CompassScreen />);
    await act(async () => {});
    await act(async () => {});
    await screen.unmount();
    expect(remove).toHaveBeenCalled();
  });
});
