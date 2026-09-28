import AsyncStorage from '@react-native-async-storage/async-storage';

import { STREAK_MILESTONE_BONUS, XP_RULES } from '../../lib/progress';
import { initialStreak } from '../../lib/streak';
import { useProgress } from '../progress';
import { setStreakEventListener, STREAK_STORAGE_KEY, streakRewards, useStreak } from '../streak';

const initial = useStreak.getState();

beforeEach(async () => {
  useStreak.setState(initial, true);
  await AsyncStorage.clear();
});

describe('streak store', () => {
  it('starts from the engine initial state', () => {
    const { dispatch, setLastSeen, applyRebuilt, lastSeen, ...values } = useStreak.getState();
    expect(typeof applyRebuilt).toBe('function');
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

  it('replaces engine values with a rebuilt joint streak, keeping lastSeen', () => {
    useStreak.getState().setLastSeen('2026-10-18T06:00:00.000Z');
    const rebuilt = { ...initialStreak, current: 5, best: 7, lastCountedDay: '2026-10-18' };
    useStreak.getState().applyRebuilt(rebuilt);
    const { current, best, lastCountedDay, lastSeen } = useStreak.getState();
    expect({ current, best, lastCountedDay, lastSeen }).toEqual({
      current: 5,
      best: 7,
      lastCountedDay: '2026-10-18',
      lastSeen: '2026-10-18T06:00:00.000Z',
    });
  });

  it('notifies the registered listener of dispatched events', () => {
    const seen: string[] = [];
    setStreakEventListener((e) => seen.push(e.type));
    useStreak.getState().dispatch({ type: 'dayCompleted', day: '2026-09-27', by: 'me' });
    setStreakEventListener(null);
    useStreak.getState().dispatch({ type: 'dayRolled', today: '2026-09-28' });
    expect(seen).toEqual(['dayCompleted']);
  });
});

describe('streak rewards', () => {
  const progressInitial = useProgress.getState();
  beforeEach(() => useProgress.setState(progressInitial, true));

  it('awards the 7-day milestone once, when the streak reaches it', () => {
    useStreak.setState({ ...initialStreak, current: 6, best: 6, lastCountedDay: '2026-09-26' });
    useStreak.getState().dispatch({ type: 'dayCompleted', day: '2026-09-27', by: 'me' });
    useStreak.getState().dispatch({ type: 'dayCompleted', day: '2026-09-27', by: 'partner' });
    const p = useProgress.getState().progress;
    expect(p.xp).toBe(STREAK_MILESTONE_BONUS[7]);
    expect(p.counts.bestStreak).toBe(7);
    expect(p.badges).toContain('streak-7');
  });

  it('awards shabbatKept once per counted rest window', () => {
    const { dispatch } = useStreak.getState();
    dispatch({ type: 'restWindowEnded', windowId: '2026-10-02-shabbat' });
    dispatch({ type: 'restWindowEnded', windowId: '2026-10-02-shabbat' });
    const p = useProgress.getState().progress;
    expect(useStreak.getState().shabbatotKept).toBe(1);
    expect(p.xp).toBe(XP_RULES.shabbatKept);
    expect(p.counts.shabbatotKept).toBe(1);
  });

  it('rewards a rebuilt joint streak only for crossings and newly counted windows', () => {
    useStreak.setState({ ...initialStreak, current: 6, countedRestWindowIds: ['2026-09-25-shabbat'], shabbatotKept: 1 });
    const rebuilt = {
      ...initialStreak,
      current: 8,
      best: 8,
      lastCountedDay: '2026-09-28',
      countedRestWindowIds: ['2026-09-25-shabbat', '2026-10-02-shabbat'],
      shabbatotKept: 2,
    };
    useStreak.getState().applyRebuilt(rebuilt);
    useStreak.getState().applyRebuilt(rebuilt);
    const p = useProgress.getState().progress;
    expect(p.xp).toBe(STREAK_MILESTONE_BONUS[7] + XP_RULES.shabbatKept);
    expect(p.counts.shabbatotKept).toBe(1);
  });

  it('lists nothing when the streak does not grow', () => {
    expect(streakRewards(initialStreak, initialStreak)).toEqual([]);
  });
});
