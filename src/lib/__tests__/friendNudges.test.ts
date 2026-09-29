import { pickFriendIncoming } from '../friendNudges';

const n = (id: string, sender: string, day: string, createdAt = `${day}T08:00:00Z`) => ({ id, sender, day, createdAt });
const o = { friendIds: ['a', 'b'], seen: ['old'], today: '2026-09-29' };

describe('pickFriendIncoming', () => {
  it('keeps recent unseen nudges from current friends, newest first', () => {
    const out = pickFriendIncoming(
      [n('1', 'a', '2026-09-28'), n('2', 'b', '2026-09-29'), n('old', 'a', '2026-09-29'), n('3', 'zz', '2026-09-29')],
      o,
    );
    expect(out.map((x) => x.id)).toEqual(['2', '1']);
  });

  it('drops old, far-future and duplicate nudges', () => {
    const out = pickFriendIncoming(
      [n('1', 'a', '2026-09-20'), n('2', 'a', '2026-10-05'), n('3', 'a', '2026-09-30'), n('3', 'a', '2026-09-30')],
      o,
    );
    expect(out.map((x) => x.id)).toEqual(['3']);
  });
});
