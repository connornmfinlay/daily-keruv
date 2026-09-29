import type { ProgressShareService } from '../../services/progressShare';
import {
  PUSH_DEBOUNCE_MS,
  currentSummary,
  setProgressShareServiceForTests,
  setShareProgress,
  startProgressPush,
  syncProgressNow,
} from '../progressShare';
import { useProgress } from '../progress';
import { useSettings } from '../settings';
import { useStreak } from '../streak';

function mockService() {
  return {
    push: jest.fn(async () => 'ok' as const),
    remove: jest.fn(async () => 'ok' as const),
    pull: jest.fn(async () => ({ status: 'ok' as const, value: {} })),
  } satisfies ProgressShareService;
}

describe('progress share state', () => {
  beforeEach(() => {
    useSettings.setState({ shareProgress: true });
    useStreak.setState({ current: 4, shabbatotKept: 2 });
    useProgress.setState((s) => ({ progress: { ...s.progress, xp: 0 } }));
  });
  afterEach(() => {
    setProgressShareServiceForTests(undefined);
    jest.useRealTimers();
  });

  it('shares on by default and builds the summary', () => {
    expect(useSettings.getState().shareProgress).toBe(true);
    expect(currentSummary()).toEqual({ streak: 4, level: 1, xp: 0, shabbatot: 2 });
  });

  it('pushes on app open when on, deletes when off', async () => {
    const s = mockService();
    setProgressShareServiceForTests(s);
    await syncProgressNow();
    expect(s.push).toHaveBeenCalledWith({ streak: 4, level: 1, xp: 0, shabbatot: 2 });
    await setShareProgress(false);
    expect(s.remove).toHaveBeenCalledTimes(1);
    expect(useSettings.getState().shareProgress).toBe(false);
    await setShareProgress(true);
    expect(s.push).toHaveBeenCalledTimes(2);
  });

  it('debounces pushes after streak or XP changes', () => {
    jest.useFakeTimers();
    const s = mockService();
    setProgressShareServiceForTests(s);
    const stop = startProgressPush();
    useStreak.setState({ current: 5 });
    useProgress.setState((p) => ({ progress: { ...p.progress, xp: 10 } }));
    expect(s.push).not.toHaveBeenCalled();
    jest.advanceTimersByTime(PUSH_DEBOUNCE_MS);
    expect(s.push).toHaveBeenCalledTimes(1);
    stop();
  });

  it('does not schedule pushes when sharing is off', () => {
    jest.useFakeTimers();
    const s = mockService();
    setProgressShareServiceForTests(s);
    useSettings.setState({ shareProgress: false });
    const stop = startProgressPush();
    useStreak.setState({ current: 9 });
    jest.advanceTimersByTime(PUSH_DEBOUNCE_MS * 2);
    expect(s.push).not.toHaveBeenCalled();
    stop();
  });
});
