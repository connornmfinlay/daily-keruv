import { useHomeChecklist } from '../homeChecklist';

const initial = useHomeChecklist.getState();

beforeEach(() => useHomeChecklist.setState(initial, true));

describe('home checklist store', () => {
  it('ticks and unticks an item', () => {
    const { toggle } = useHomeChecklist.getState();
    toggle('menorah');
    expect(useHomeChecklist.getState().done).toEqual({ menorah: true });
    toggle('menorah');
    expect(useHomeChecklist.getState().done).toEqual({});
  });

  it('keeps ticks between visits, with no week or date to expire them', () => {
    const { toggle } = useHomeChecklist.getState();
    toggle('menorah');
    toggle('chumash');
    expect(useHomeChecklist.getState().done).toEqual({ menorah: true, chumash: true });
  });

  it('reset clears the ticks', () => {
    useHomeChecklist.getState().toggle('menorah');
    useHomeChecklist.getState().reset();
    expect(useHomeChecklist.getState().done).toEqual({});
  });
});
