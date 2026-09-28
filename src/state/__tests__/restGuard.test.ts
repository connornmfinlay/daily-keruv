import { isRestNow } from '../restGuard';
import { useSettings } from '../settings';

const initial = useSettings.getState();
const jerusalem = {
  name: 'Jerusalem',
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  israel: true,
};

beforeEach(() => useSettings.setState(initial, true));

describe('isRestNow', () => {
  it('is false without a location', () => {
    expect(isRestNow(new Date('2026-11-07T09:00:00Z'))).toBe(false);
  });

  it('is true on Shabbat and false on a weekday at the user location', () => {
    useSettings.getState().setLocation(jerusalem);
    expect(isRestNow(new Date('2026-11-07T09:00:00Z'))).toBe(true); // Shabbat, noon
    expect(isRestNow(new Date('2026-11-04T09:00:00Z'))).toBe(false); // Wednesday
  });

  it('follows the saved candle-lighting setting', () => {
    useSettings.getState().setLocation(jerusalem);
    // Friday 17:45 in Jerusalem (sunset ~18:14): in the window only with a 40-minute lead time.
    const friday = new Date('2026-10-09T14:45:00Z');
    expect(isRestNow(friday)).toBe(false);
    useSettings.setState({ candleLightingMinutes: 40 });
    expect(isRestNow(friday)).toBe(true);
  });
});
