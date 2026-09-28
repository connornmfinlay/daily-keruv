import AsyncStorage from '@react-native-async-storage/async-storage';

import { SETTINGS_STORAGE_KEY, parseLocationInput, useSettings, type Location } from '../settings';

const jerusalem: Location = {
  name: 'Jerusalem',
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
};

const initial = useSettings.getState();

beforeEach(async () => {
  useSettings.setState(initial, true);
  await AsyncStorage.clear();
});

describe('settings store defaults', () => {
  it('has the documented defaults', () => {
    const s = useSettings.getState();
    expect(s.language).toBe('en');
    expect(s.themePref).toBe('system');
    expect(s.tradition).toBe('ashkenazi');
    expect(s.location).toBeNull();
    expect(s.candleLightingMinutes).toBe(18);
    expect(s.havdalahMinutes).toBe(50);
    expect(s.compassMode).toBe('greatCircle');
    expect(s.onboarded).toBe(false);
  });
});

describe('settings store setters', () => {
  it('sets language, theme and tradition', () => {
    const s = useSettings.getState();
    s.setLanguage('he');
    s.setThemePref('dark');
    s.setTradition('sephardi');
    const next = useSettings.getState();
    expect(next.language).toBe('he');
    expect(next.themePref).toBe('dark');
    expect(next.tradition).toBe('sephardi');
  });

  it('sets and clears location', () => {
    useSettings.getState().setLocation(jerusalem);
    expect(useSettings.getState().location).toEqual(jerusalem);
    useSettings.getState().setLocation(null);
    expect(useSettings.getState().location).toBeNull();
  });

  it('sets candle lighting and havdalah minutes, allowing 0 for havdalah', () => {
    useSettings.getState().setCandleLightingMinutes(40);
    useSettings.getState().setHavdalahMinutes(0);
    expect(useSettings.getState().candleLightingMinutes).toBe(40);
    expect(useSettings.getState().havdalahMinutes).toBe(0);
  });

  it('sets the compass mode', () => {
    useSettings.getState().setCompassMode('rhumb');
    expect(useSettings.getState().compassMode).toBe('rhumb');
  });

  it('persists state to AsyncStorage', async () => {
    useSettings.getState().setTradition('sephardi');
    useSettings.getState().setCompassMode('rhumb');
    useSettings.getState().setLocation(jerusalem);
    await new Promise((r) => setTimeout(r, 0));
    const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
    const saved = JSON.parse(raw ?? '{}').state;
    expect(saved.tradition).toBe('sephardi');
    expect(saved.location).toEqual(jerusalem);
    expect(saved.compassMode).toBe('rhumb');
    expect(saved.setTradition).toBeUndefined();
  });

  it('rehydrates from AsyncStorage', async () => {
    await AsyncStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { themePref: 'light', language: 'he' }, version: 0 }),
    );
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().themePref).toBe('light');
    expect(useSettings.getState().language).toBe('he');
    expect(useSettings.getState().candleLightingMinutes).toBe(18);
  });

  it('persists the onboarded flag', async () => {
    useSettings.getState().setOnboarded(true);
    await new Promise((r) => setTimeout(r, 0));
    const saved = JSON.parse((await AsyncStorage.getItem(SETTINGS_STORAGE_KEY)) ?? '{}').state;
    expect(saved.onboarded).toBe(true);
  });

  it('treats earlier users with a saved location as onboarded', async () => {
    await AsyncStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { location: jerusalem }, version: 0 }),
    );
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().onboarded).toBe(true);
  });

  it('keeps earlier users without a location un-onboarded', async () => {
    await AsyncStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { language: 'he', location: null }, version: 0 }),
    );
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().onboarded).toBe(false);
  });

  it('respects a stored onboarded flag', async () => {
    await AsyncStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { location: jerusalem, onboarded: false }, version: 0 }),
    );
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().onboarded).toBe(false);
  });
});

describe('parseLocationInput', () => {
  const valid = {
    name: ' Jerusalem ',
    latitude: '31.778',
    longitude: '35.235',
    timeZone: 'Asia/Jerusalem',
    israel: true,
  };

  it('parses valid input', () => {
    expect(parseLocationInput(valid)).toEqual({
      ok: true,
      location: {
        name: 'Jerusalem',
        latitude: 31.778,
        longitude: 35.235,
        timeZone: 'Asia/Jerusalem',
        israel: true,
      },
    });
  });

  it('rejects missing name', () => {
    expect(parseLocationInput({ ...valid, name: '  ' })).toEqual({ ok: false, error: 'name' });
  });

  it('rejects out-of-range or non-numeric coordinates', () => {
    expect(parseLocationInput({ ...valid, latitude: '91' })).toEqual({ ok: false, error: 'latitude' });
    expect(parseLocationInput({ ...valid, latitude: 'abc' })).toEqual({ ok: false, error: 'latitude' });
    expect(parseLocationInput({ ...valid, latitude: '' })).toEqual({ ok: false, error: 'latitude' });
    expect(parseLocationInput({ ...valid, longitude: '-181' })).toEqual({ ok: false, error: 'longitude' });
  });

  it('rejects unknown time zones', () => {
    expect(parseLocationInput({ ...valid, timeZone: 'Mars/Olympus' })).toEqual({
      ok: false,
      error: 'timeZone',
    });
    expect(parseLocationInput({ ...valid, timeZone: '' })).toEqual({ ok: false, error: 'timeZone' });
  });
});
