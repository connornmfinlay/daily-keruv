import { defaultPrefs } from '../../lib/notifications';
import { mergePersistedPrefs, useNotificationPrefs } from '../notifications';

const initial = useNotificationPrefs.getState();

describe('useNotificationPrefs', () => {
  beforeEach(() => useNotificationPrefs.setState(initial, true));

  const reminder = (id: string) =>
    useNotificationPrefs.getState().prefs.reminders.find((r) => r.id === id);

  it('starts from defaultPrefs()', () => {
    expect(useNotificationPrefs.getState().prefs).toEqual(defaultPrefs());
  });

  it('updates a single reminder', () => {
    const s = useNotificationPrefs.getState();
    s.setEnabled('mincha', false);
    s.setDays('mincha', [5, 1, 1, 3]);
    s.setTime('mincha', { type: 'clock', hhmm: '13:30' });
    expect(reminder('mincha')).toMatchObject({
      enabled: false,
      days: [1, 3, 5],
      at: { type: 'clock', hhmm: '13:30' },
    });
    expect(reminder('shacharit')).toEqual(defaultPrefs().reminders[0]);
  });

  it('sets quiet hours and resets to defaults', () => {
    const s = useNotificationPrefs.getState();
    s.setQuietHours({ start: '22:00', end: '07:00' });
    expect(useNotificationPrefs.getState().prefs.quietHours).toEqual({
      start: '22:00',
      end: '07:00',
    });
    s.reset();
    expect(useNotificationPrefs.getState().prefs).toEqual(defaultPrefs());
  });
});

describe('mergePersistedPrefs', () => {
  it('keeps stored reminders and appends default ones added later', () => {
    const current = { prefs: defaultPrefs() };
    const stored = defaultPrefs();
    stored.reminders = stored.reminders.filter((r) => r.id !== 'omer');
    stored.reminders[0] = { ...stored.reminders[0], enabled: false };
    const merged = mergePersistedPrefs({ prefs: stored }, current);
    expect(merged.prefs.reminders[0].enabled).toBe(false);
    expect(merged.prefs.reminders.map((r) => r.id)).toContain('omer');
    expect(merged.prefs.reminders.length).toBe(defaultPrefs().reminders.length);
  });

  it('falls back to the current state when nothing valid is stored', () => {
    const current = { prefs: defaultPrefs() };
    expect(mergePersistedPrefs(undefined, current)).toBe(current);
    expect(mergePersistedPrefs({}, current)).toBe(current);
  });
});
