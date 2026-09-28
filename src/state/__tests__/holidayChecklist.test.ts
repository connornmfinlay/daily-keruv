import { holidayTickKey, useHolidayChecklist } from '../holidayChecklist';

const initial = useHolidayChecklist.getState();

beforeEach(() => useHolidayChecklist.setState(initial, true));

describe('holiday checklist store', () => {
  it('ticks and unticks an item', () => {
    const { toggle } = useHolidayChecklist.getState();
    toggle('sukkot:5787', 2);
    expect(useHolidayChecklist.getState().done).toEqual({ [holidayTickKey('sukkot:5787', 2)]: true });
    toggle('sukkot:5787', 2);
    expect(useHolidayChecklist.getState().done).toEqual({});
  });

  it('keeps other holidays in the same year', () => {
    const { toggle } = useHolidayChecklist.getState();
    toggle('sukkot:5787', 0);
    toggle('yom-kippur:5787', 1);
    expect(Object.keys(useHolidayChecklist.getState().done).sort()).toEqual([
      'sukkot:5787:0',
      'yom-kippur:5787:1',
    ]);
  });

  it('starts fresh in a new Hebrew year', () => {
    const { toggle } = useHolidayChecklist.getState();
    toggle('sukkot:5787', 0);
    toggle('sukkot:5788', 0);
    const { done } = useHolidayChecklist.getState();
    expect(done['sukkot:5787:0']).toBeUndefined();
    expect(done['sukkot:5788:0']).toBe(true);
  });
});
