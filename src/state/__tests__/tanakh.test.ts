import AsyncStorage from '@react-native-async-storage/async-storage';

import { XP_RULES } from '../../lib/progress';
import { useProgress } from '../progress';
import { useStreak } from '../streak';
import { useTanakh } from '../tanakh';

const initialTanakh = useTanakh.getState();
const initialProgress = useProgress.getState();
const initialStreak = useStreak.getState();
const DAY = '2026-09-28';

beforeEach(async () => {
  useTanakh.setState(initialTanakh, true);
  useProgress.setState(initialProgress, true);
  useStreak.setState(initialStreak, true);
  await AsyncStorage.clear();
});

describe('tanakh store', () => {
  it('awards XP once per chapter, even when re-marked on a later day', () => {
    const first = useTanakh.getState().markRead({ book: 'Ruth', chapter: 1 }, DAY);
    expect(first).toEqual({ gained: XP_RULES.learningChunk, alreadyRead: false });
    const again = useTanakh.getState().markRead({ book: 'Ruth', chapter: 1 }, '2026-09-29');
    expect(again).toEqual({ gained: 0, alreadyRead: true });
    expect(useProgress.getState().progress.xp).toBe(XP_RULES.learningChunk);
    expect(useTanakh.getState().read).toEqual({ Ruth: [1] });
  });

  it('counts the day for the joint streak', () => {
    useTanakh.getState().markRead({ book: 'Ruth', chapter: 1 }, DAY);
    expect(useStreak.getState().lastCountedDay).toBe(DAY);
  });

  it('remembers the last chapter opened and persists on-device', async () => {
    useTanakh.getState().openChapter({ book: 'Jonah', chapter: 2 });
    expect(useTanakh.getState().last).toEqual({ book: 'Jonah', chapter: 2 });
    const saved = JSON.parse((await AsyncStorage.getItem('daily-keruv/tanakh'))!);
    expect(saved.state.last).toEqual({ book: 'Jonah', chapter: 2 });
  });
});
