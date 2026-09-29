import AsyncStorage from '@react-native-async-storage/async-storage';

import { XP_RULES } from '../../lib/progress';
import { useProgress } from '../progress';
import { useStreak } from '../streak';
import { useReading } from '../reading';
import { syncTrackChapter, useTanakh } from '../tanakh';

const initialTanakh = useTanakh.getState();
const initialProgress = useProgress.getState();
const initialStreak = useStreak.getState();
const initialReading = useReading.getState();
const DAY = '2026-09-28';

beforeEach(async () => {
  useTanakh.setState(initialTanakh, true);
  useProgress.setState(initialProgress, true);
  useStreak.setState(initialStreak, true);
  useReading.setState(initialReading, true);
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

describe('daily track bridge', () => {
  const complete = (bookId: string, unitIndex: number, chunkIndex: number, chunkCount: number) =>
    useReading.getState().completeChunk(bookId, { unitIndex, chunkIndex }, { chunkCount, unitCount: 929 }, DAY);

  it('marks the chapter read once every chunk of the track unit is complete, with no extra XP', () => {
    complete('tanakh', 50, 0, 2);
    expect(syncTrackChapter('tanakh', 50, 2)).toBeNull();
    expect(useTanakh.getState().read).toEqual({});

    complete('tanakh', 50, 1, 2);
    const xp = useProgress.getState().progress.xp;
    expect(syncTrackChapter('tanakh', 50, 2)).toEqual({ book: 'Exodus', chapter: 1 });
    expect(useTanakh.getState().read).toEqual({ Exodus: [1] });
    expect(useProgress.getState().progress.xp).toBe(xp);
  });

  it('ignores other books and is one-way', () => {
    complete('talmud', 0, 0, 1);
    expect(syncTrackChapter('talmud', 0, 1)).toBeNull();
    useTanakh.getState().markRead({ book: 'Genesis', chapter: 1 }, DAY);
    expect(useReading.getState().completedChunks).toEqual({ 'talmud:0:0': true });
    expect(useTanakh.getState().read).toEqual({ Genesis: [1] });
  });
});
