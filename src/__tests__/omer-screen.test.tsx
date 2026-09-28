import { act, fireEvent, render, screen } from '@testing-library/react-native';

import HomeScreen from '../../app/(tabs)/index';
import OmerScreen from '../../app/omer';
import { setLanguage } from '../i18n';
import { initialProgress, XP_RULES } from '../lib/progress';
import { omerKey } from '../lib/omer';
import { useOmer } from '../state/omer';
import { useProgress } from '../state/progress';
import { useSettings, type Location } from '../state/settings';

const jerusalem: Location = {
  name: 'Jerusalem',
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
};

// Year 5786: night 1 is the evening of Thu 2 Apr 2026.
const SUN_EVENING = new Date('2026-04-05T17:30:00Z'); // 20:30 Sun 5 Apr: night 4
const SUN_MORNING = new Date('2026-04-05T06:00:00Z'); // 09:00: still night 3's count
const FRI_EVENING = new Date('2026-04-03T17:30:00Z'); // Shabbat has begun
const AUTUMN = new Date('2026-09-27T05:00:00Z');

const initialSettings = useSettings.getState();
const initialOmer = useOmer.getState();
const initialProgressStore = useProgress.getState();

async function renderAt(now: Date, ui = <OmerScreen />) {
  jest.useFakeTimers({ now });
  await render(ui);
}

describe('OmerScreen', () => {
  beforeEach(async () => {
    useSettings.setState({ ...initialSettings, location: jerusalem, tradition: 'ashkenazi' }, true);
    useOmer.setState(initialOmer, true);
    useProgress.setState(initialProgressStore, true);
    await setLanguage('en');
  });

  afterEach(() => jest.useRealTimers());

  it("shows tonight's blessing, count and HaRachaman", async () => {
    await renderAt(SUN_EVENING);
    expect(screen.getByTestId('omer-night')).toHaveTextContent('Night 4 of 49');
    expect(screen.getByTestId('omer-blessing')).toBeTruthy();
    expect(screen.getByTestId('omer-count-he')).toHaveTextContent('הַיּוֹם אַרְבָּעָה יָמִים בָּעֹמֶר.');
    expect(screen.getByTestId('omer-count-en')).toHaveTextContent('Today is 4 days of the Omer.');
    expect(screen.getByTestId('omer-harachaman')).toBeTruthy();
    expect(screen.getByTestId('omer-customs-ashkenazi')).toHaveTextContent(/Your tradition/);
    expect(screen.getByTestId('omer-missed')).toBeTruthy();
  });

  it('uses the Sephardi wording for a Sephardi user', async () => {
    useSettings.setState({ tradition: 'sephardi' });
    await renderAt(SUN_EVENING);
    expect(screen.getByTestId('omer-count-he')).toHaveTextContent(/לָעֹמֶר/);
    expect(screen.getByTestId('omer-customs-sephardi')).toHaveTextContent(/Your tradition/);
  });

  it('ticks the night once, gives a little XP and fills the dot', async () => {
    await renderAt(SUN_EVENING);
    expect(screen.getByTestId('omer-dot-4').props.accessibilityState).toEqual({ selected: false });
    await fireEvent.press(screen.getByTestId('omer-counted'));
    expect(useOmer.getState().counted[omerKey(5786, 4)]).toBe(true);
    expect(useProgress.getState().progress.xp).toBe(XP_RULES.omerCounted);
    expect(screen.queryByTestId('omer-counted')).toBeNull();
    expect(screen.getByTestId('omer-counted-done')).toBeTruthy();
    expect(screen.getByTestId('omer-dot-4').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByText('1 of 49 nights counted')).toBeTruthy();
  });

  it('awards the 49 badge when the last night is counted', async () => {
    const counted: Record<string, true> = {};
    for (let n = 1; n <= 48; n++) counted[omerKey(5786, n)] = true;
    useOmer.setState({ counted });
    // Evening of Wed 20 May 2026 starts night 49.
    await renderAt(new Date('2026-05-20T17:30:00Z'));
    expect(screen.getByTestId('omer-night')).toHaveTextContent('Night 49 of 49');
    await fireEvent.press(screen.getByTestId('omer-counted'));
    expect(useProgress.getState().progress.badges).toContain('omer-49');
  });

  it('before nightfall it says to count without a blessing and hides the blessing', async () => {
    await renderAt(SUN_MORNING);
    expect(screen.getByTestId('omer-night')).toHaveTextContent("Last night's count (night 3 of 49)");
    expect(screen.getByTestId('omer-day-hint')).toBeTruthy();
    expect(screen.queryByTestId('omer-blessing')).toBeNull();
  });

  it('on a Shabbat night points to the printed siddur and offers no tick', async () => {
    await renderAt(FRI_EVENING);
    expect(screen.getByTestId('omer-rest-note')).toHaveTextContent(/count from your printed siddur/);
    expect(screen.queryByTestId('omer-counted')).toBeNull();
    expect(screen.queryByTestId('omer-blessing')).toBeNull();
  });

  it('outside the Omer shows when counting begins', async () => {
    await renderAt(AUTUMN);
    expect(screen.getByTestId('omer-not-now')).toBeTruthy();
    expect(screen.getByText('Counting begins on the evening of Thursday, April 22.')).toBeTruthy();
    expect(screen.getByTestId('omer-customs')).toBeTruthy();
  });

  it('asks for a location when none is set', async () => {
    useSettings.setState({ location: null });
    await renderAt(SUN_EVENING);
    expect(screen.getByTestId('omer-need-location')).toBeTruthy();
  });

  it('renders in Hebrew', async () => {
    await setLanguage('he');
    await renderAt(SUN_EVENING);
    expect(screen.getByTestId('omer-night')).toHaveTextContent('לילה 4 מתוך 49');
    expect(screen.getByText('ספרתי')).toBeTruthy();
  });
});

describe('Home OmerCard', () => {
  beforeEach(async () => {
    useSettings.setState({ ...initialSettings, location: jerusalem, tradition: 'ashkenazi' }, true);
    useOmer.setState(initialOmer, true);
    useProgress.setState({ ...initialProgressStore, progress: initialProgress }, true);
    await setLanguage('en');
  });

  afterEach(() => jest.useRealTimers());

  it('appears after tzeit during the Omer', async () => {
    await renderAt(SUN_EVENING, <HomeScreen />);
    expect(screen.getByTestId('omer-card')).toHaveTextContent(/Tonight is night 4 of the Omer\./);
    useOmer.getState().markCounted(5786, 4);
    await act(() => jest.advanceTimersByTime(1));
    expect(screen.getByTestId('omer-card')).toHaveTextContent(/Night 4 counted/);
  });

  it('is hidden before tzeit, outside the Omer and during Shabbat', async () => {
    await renderAt(SUN_MORNING, <HomeScreen />);
    expect(screen.queryByTestId('omer-card')).toBeNull();
    await screen.unmount();
    await renderAt(AUTUMN, <HomeScreen />);
    expect(screen.queryByTestId('omer-card')).toBeNull();
    await screen.unmount();
    await renderAt(FRI_EVENING, <HomeScreen />);
    expect(screen.queryByTestId('omer-card')).toBeNull();
  });
});
