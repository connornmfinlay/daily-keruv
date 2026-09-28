import AsyncStorage from '@react-native-async-storage/async-storage';

import { XP_RULES } from '../../lib/progress';
import { useProgress } from '../progress';
import { START, useReading } from '../reading';
import { useStreak } from '../streak';

const initialReading = useReading.getState();
const initialProgress = useProgress.getState();
const initialStreak = useStreak.getState();
const DAY = '2026-09-28';
const counts = { chunkCount: 2, unitCount: 3 };

beforeEach(async () => {
  useReading.setState(initialReading, true);
  useProgress.setState(initialProgress, true);
  useStreak.setState(initialStreak, true);
  await AsyncStorage.clear();
});

describe('reading store', () => {
  it('awards learningChunk XP once per chunk, even on a later day', () => {
    const first = useReading.getState().completeChunk('orot', START, counts, DAY);
    expect(first).toEqual({ gained: XP_RULES.learningChunk, alreadyCompleted: false, next: { unitIndex: 0, chunkIndex: 1 } });
    const again = useReading.getState().completeChunk('orot', START, counts, '2026-09-29');
    expect(again.gained).toBe(0);
    expect(again.alreadyCompleted).toBe(true);
    expect(useProgress.getState().progress.xp).toBe(XP_RULES.learningChunk);
    expect(useReading.getState().completedChunks).toEqual({ 'orot:0:0': true });
  });

  it('counts the day for the joint streak once', () => {
    useReading.getState().completeChunk('orot', START, counts, DAY);
    useReading.getState().completeChunk('orot', { unitIndex: 0, chunkIndex: 1 }, counts, DAY);
    expect(useStreak.getState().lastCountedDay).toBe(DAY);
    expect(useStreak.getState().current).toBe(1);
  });

  it('advances the position only when the chunk was the current one', () => {
    const s = () => useReading.getState();
    s().completeChunk('orot', { unitIndex: 2, chunkIndex: 0 }, counts, DAY); // e.g. a Daf Yomi page
    expect(s().positions.orot).toBeUndefined();
    s().setChunkCount('orot', 2);
    s().completeChunk('orot', START, counts, DAY);
    s().completeChunk('orot', { unitIndex: 0, chunkIndex: 1 }, counts, DAY);
    expect(s().positions.orot).toEqual({ unitIndex: 1, chunkIndex: 0 });
    expect(s().chunkCounts.orot).toBeUndefined(); // new unit: count unknown until fetched
  });

  it('marks a book finished one past its last unit', () => {
    useReading.setState({ positions: { orot: { unitIndex: 2, chunkIndex: 1 } } });
    const r = useReading.getState().completeChunk('orot', { unitIndex: 2, chunkIndex: 1 }, counts, DAY);
    expect(r.next).toBeNull();
    expect(useReading.getState().positions.orot).toEqual({ unitIndex: 3, chunkIndex: 0 });
  });
});
