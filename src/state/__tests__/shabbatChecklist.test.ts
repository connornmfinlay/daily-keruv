import { useShabbatChecklist } from '../shabbatChecklist';

const initial = useShabbatChecklist.getState();

beforeEach(() => useShabbatChecklist.setState(initial, true));

describe('shabbat checklist store', () => {
  it('ticks and unticks an item', () => {
    const { toggle } = useShabbatChecklist.getState();
    toggle('w1', 'wine');
    expect(useShabbatChecklist.getState().done).toEqual({ wine: true });
    toggle('w1', 'wine');
    expect(useShabbatChecklist.getState().done).toEqual({});
  });

  it('starts fresh when the Shabbat changes', () => {
    const { toggle } = useShabbatChecklist.getState();
    toggle('w1', 'wine');
    toggle('w1', 'candles');
    toggle('w2', 'wine');
    expect(useShabbatChecklist.getState()).toMatchObject({ weekKey: 'w2', done: { wine: true } });
    expect(useShabbatChecklist.getState().done.candles).toBeUndefined();
  });

  it('reset clears the ticks', () => {
    useShabbatChecklist.getState().toggle('w1', 'wine');
    useShabbatChecklist.getState().reset('w1');
    expect(useShabbatChecklist.getState().done).toEqual({});
  });
});
