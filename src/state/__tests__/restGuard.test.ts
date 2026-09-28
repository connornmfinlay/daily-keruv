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
});
