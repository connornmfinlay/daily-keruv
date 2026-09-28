import AsyncStorage from '@react-native-async-storage/async-storage';

import { foundationsPath } from '../../lib/kavanah';
import { initialProgress, XP_RULES } from '../../lib/progress';
import { noteKey, PROGRESS_STORAGE_KEY, useProgress } from '../progress';

const initial = useProgress.getState();
const unit = foundationsPath.units[0];
const DAY = '2026-09-27';

beforeEach(async () => {
  useProgress.setState(initial, true);
  await AsyncStorage.clear();
});

describe('progress store', () => {
  it('starts empty', () => {
    const s = useProgress.getState();
    expect(s.completedLessons).toEqual([]);
    expect(s.notes).toEqual({});
    expect(s.progress).toEqual(initialProgress);
  });

  it('awards lesson XP once, even on a later day', () => {
    const lesson = unit.lessons[0];
    const first = useProgress.getState().completeLesson(foundationsPath, lesson.id, DAY);
    expect(first.gained).toBe(XP_RULES.kavanahLesson);
    expect(first.alreadyCompleted).toBe(false);
    const again = useProgress.getState().completeLesson(foundationsPath, lesson.id, '2026-09-28');
    expect(again.gained).toBe(0);
    expect(again.alreadyCompleted).toBe(true);
    const s = useProgress.getState();
    expect(s.completedLessons).toEqual([lesson.id]);
    expect(s.progress.xp).toBe(XP_RULES.kavanahLesson);
  });

  it('counts a unit and earns its badge when the last lesson of the unit is done', () => {
    let last;
    for (const l of unit.lessons) last = useProgress.getState().completeLesson(foundationsPath, l.id, DAY);
    expect(last?.unitCompleted).toBe(unit.id);
    expect(last?.newBadges.map((b) => b.id)).toContain('first-kavanah-unit');
    expect(useProgress.getState().progress.counts.kavanahUnitsCompleted).toBe(1);
  });

  it('ignores unknown lesson ids', () => {
    const r = useProgress.getState().completeLesson(foundationsPath, 'nope', DAY);
    expect(r.gained).toBe(0);
    expect(useProgress.getState().completedLessons).toEqual([]);
  });

  it('stores private notes per reflect block and persists them', async () => {
    useProgress.getState().setNote(noteKey('l1', 3), 'my thought');
    expect(useProgress.getState().notes['l1#3']).toBe('my thought');
    const raw = await AsyncStorage.getItem(PROGRESS_STORAGE_KEY);
    expect(JSON.parse(raw ?? '{}').state.notes['l1#3']).toBe('my thought');
  });
});

describe('recordAction', () => {
  it('awards XP once per action per day', () => {
    const { recordAction } = useProgress.getState();
    expect(recordAction({ type: 'factRead', factId: 'f1' }, DAY).gained).toBe(XP_RULES.factRead);
    expect(recordAction({ type: 'factRead', factId: 'f1' }, DAY).gained).toBe(0);
    expect(recordAction({ type: 'factRead', factId: 'f1' }, '2026-09-28').gained).toBe(XP_RULES.factRead);
    expect(useProgress.getState().progress.xp).toBe(2 * XP_RULES.factRead);
  });

  it('queues a new badge once, with its date, and dismisses it', () => {
    const { recordAction } = useProgress.getState();
    recordAction({ type: 'mitzvahRead', mitzvahId: 'm1' }, DAY);
    recordAction({ type: 'mitzvahRead', mitzvahId: 'm2' }, '2026-09-28');
    const s = useProgress.getState();
    expect(s.celebrations.map((c) => (c.kind === 'badge' ? c.badge.id : c.kind))).toEqual(['first-mitzvah']);
    expect(s.badgeDates['first-mitzvah']).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    s.dismissCelebration();
    expect(useProgress.getState().celebrations).toEqual([]);
  });

  it('queues a level-up', () => {
    useProgress.getState().recordAction({ type: 'streakMilestone', days: 30 }, DAY);
    expect(useProgress.getState().celebrations[0].kind).toBe('level');
  });

  it('does not persist the celebration queue', async () => {
    useProgress.getState().recordAction({ type: 'mitzvahRead', mitzvahId: 'm1' }, DAY);
    const raw = await AsyncStorage.getItem(PROGRESS_STORAGE_KEY);
    const saved = JSON.parse(raw ?? '{}').state;
    expect(saved.celebrations).toBeUndefined();
    expect(saved.badgeDates['first-mitzvah']).toBeDefined();
  });
});
