import {
  dedupeNudges,
  markSeen,
  NUDGE_SEEN_CAP,
  oldestNudgeDay,
  pickIncoming,
  sendBlock,
  type NudgeEvent,
} from '../nudges';

const n = (clientId: string, day: string, sender = 'partner', createdAt = `${day}T08:00:00Z`): NudgeEvent => ({
  clientId,
  sender,
  kind: 'cheer',
  day,
  createdAt,
});
const base = { enabled: true, restNow: false, lastSentDay: null, today: '2026-10-14' };

describe('sendBlock (rate limit and rest window)', () => {
  it('allows a first nudge', () => expect(sendBlock(base)).toBeNull());
  it('allows one on a later day', () => expect(sendBlock({ ...base, lastSentDay: '2026-10-13' })).toBeNull());
  it('allows only one per day', () => expect(sendBlock({ ...base, lastSentDay: '2026-10-14' })).toBe('limit'));
  it('never during a rest window', () => expect(sendBlock({ ...base, restNow: true })).toBe('rest'));
  it('respects the setting', () => expect(sendBlock({ ...base, enabled: false })).toBe('off'));
});

describe('pickIncoming', () => {
  const o = { myId: 'me', seen: [] as string[], today: '2026-10-14', restNow: false, enabled: true };

  it('shows the newest unseen nudge from the partner', () => {
    const list = [n('a', '2026-10-13'), n('b', '2026-10-14')];
    expect(pickIncoming(list, o)?.clientId).toBe('b');
  });
  it('ignores my own nudges and seen ones', () => {
    expect(pickIncoming([n('a', '2026-10-14', 'me')], o)).toBeNull();
    expect(pickIncoming([n('a', '2026-10-14')], { ...o, seen: ['a'] })).toBeNull();
  });
  it('dedupes by id', () => {
    expect(dedupeNudges([n('a', '2026-10-14'), n('a', '2026-10-14')])).toHaveLength(1);
  });
  it('holds nudges back during a rest window, then shows them after', () => {
    const list = [n('a', '2026-10-16')];
    expect(pickIncoming(list, { ...o, today: '2026-10-17', restNow: true })).toBeNull();
    expect(pickIncoming(list, { ...o, today: '2026-10-18', restNow: false })?.clientId).toBe('a');
  });
  it('drops stale nudges and shows nothing when turned off', () => {
    expect(pickIncoming([n('a', '2026-10-10')], o)).toBeNull();
    expect(pickIncoming([n('a', '2026-10-14')], { ...o, enabled: false })).toBeNull();
  });
});

describe('helpers', () => {
  it('finds the oldest day to fetch', () => expect(oldestNudgeDay('2026-10-14')).toBe('2026-10-12'));
  it('caps and orders the seen list', () => {
    let seen: string[] = [];
    for (let i = 0; i < NUDGE_SEEN_CAP + 5; i++) seen = markSeen(seen, `id${i}`);
    expect(seen).toHaveLength(NUDGE_SEEN_CAP);
    expect(seen[seen.length - 1]).toBe(`id${NUDGE_SEEN_CAP + 4}`);
    expect(markSeen(['a', 'b'], 'a')).toEqual(['b', 'a']);
  });
});
