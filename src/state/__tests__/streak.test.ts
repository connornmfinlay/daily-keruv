import AsyncStorage from '@react-native-async-storage/async-storage';

import { initialStreak } from '../../lib/streak';
import { STREAK_STORAGE_KEY, useStreak } from '../streak';

const initial = useStreak.getState();

beforeEach(async () => {
  useStreak.setState(initial, true);
  await AsyncStorage.clear();
});

describe('streak store', () => {
  it('starts from the engine initial state', () => {
    const { dispatch, setLastSeen, lastSeen, ...values } = useStreak.getState();
    expect(typeof dispatch).toBe('function');
    expect(typeof setLastSeen).toBe('function');
    expect(lastSeen).toBeNull();
    expect(values).toEqual(initialStreak);
  });

  it('reuses the last rest-day context for later dispatches without one', () => {
    const { dispatch } = useStreak.getState();
    // Fri done, Sat is Shabbat, Sun done: no grace used and the streak continues.
    dispatch({ type: 'dayCompleted', day: '2026-10-16', by: 'me' });
    dispatch({ type: 'dayRolled', today: '2026-10-18' }, { restDays: new Set(['2026-10-17']) });
    dispatch({ type: 'dayCompleted', day: '2026-10-18', by: 'me' });
    expect(useStreak.getState().current).toBe(2);
    expect(useStreak.getState().graceUsedWeek).toBeNull();
    // Reset the remembered context so later tests start with no rest days.
    useStreak.getState().dispatch({ type: 'dayRolled', today: '2026-10-18' }, { restDays: new Set() });
  });

  it('dispatches events through the reducer', () => {
    useStreak.getState().dispatch({ type: 'dayCompleted', day: '2026-09-27', by: 'me' });
    useStreak.getState().dispatch({ type: 'dayCompleted', day: '2026-09-28', by: 'me' });
    const s = useStreak.getState();
    expect(s.current).toBe(2);
    expect(s.best).toBe(2);
    expect(s.lastCountedDay).toBe('2026-09-28');
  });

  it('ignores completing the same day twice', () => {
    const { dispatch } = useStreak.getState();
    dispatch({ type: 'dayCompleted', day: '2026-09-27', by: 'me' });
    dispatch({ type: 'dayCompleted', day: '2026-09-27', by: 'me' });
    expect(useStreak.getState().current).toBe(1);
  });

  it('persists values (not actions) to AsyncStorage', async () => {
    useStreak.getState().dispatch({ type: 'dayCompleted', day: '2026-09-27', by: 'me' });
    await new Promise((r) => setTimeout(r, 0));
    const raw = await AsyncStorage.getItem(STREAK_STORAGE_KEY);
    const saved = JSON.parse(raw ?? '{}').state;
    expect(saved.current).toBe(1);
    expect(saved.dispatch).toBeUndefined();
  });

  it('persists lastSeen', async () => {
    useStreak.getState().setLastSeen('2026-10-18T06:00:00.000Z');
    await new Promise((r) => setTimeout(r, 0));
    const raw = await AsyncStorage.getItem(STREAK_STORAGE_KEY);
    expect(JSON.parse(raw ?? '{}').state.lastSeen).toBe('2026-10-18T06:00:00.000Z');
  });
});
