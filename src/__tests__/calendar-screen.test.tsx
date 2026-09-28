import { fireEvent, render, screen } from '@testing-library/react-native';

import HomeScreen from '../../app/(tabs)/index';
import CalendarScreen from '../../app/calendar';
import { HolidaysGuide } from '../components/HolidaysGuide';
import { setLanguage } from '../i18n';
import { useSettings, type Location } from '../state/settings';

const jerusalem: Location = {
  name: 'Jerusalem',
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
};

// Monday 14 Sep 2026, 10:00 in Jerusalem (3 Tishrei 5787, Tzom Gedalia). Sunset is about 18:20.
const MORNING = new Date('2026-09-14T07:00:00Z');
const AFTER_SUNSET = new Date('2026-09-14T16:00:00Z'); // 19:00 local

const initialSettings = useSettings.getState();

async function renderAt(now: Date, ui = <CalendarScreen />) {
  jest.useFakeTimers({ now });
  await render(ui);
}

describe('CalendarScreen', () => {
  beforeEach(async () => {
    useSettings.setState({ ...initialSettings, location: jerusalem, tradition: 'ashkenazi' }, true);
    await setLanguage('en');
  });

  afterEach(() => jest.useRealTimers());

  it('shows the month with a distinct shape for each kind of day', async () => {
    await renderAt(MORNING);
    expect(screen.getByTestId('cal-title')).toHaveTextContent('September 2026', { exact: false });
    expect(screen.getAllByTestId(/^cal-day-\d{4}-\d{2}-\d{2}$/)).toHaveLength(35);
    // Minor fast, major fast, Shabbat and Yom Tov have different glyphs.
    expect(screen.getByTestId('cal-mark-2026-09-14-fastMinor')).toHaveTextContent('△', { exact: false });
    expect(screen.getByTestId('cal-mark-2026-09-21-fastMajor')).toHaveTextContent('▲', { exact: false });
    expect(screen.getByTestId('cal-mark-2026-09-19-shabbat')).toHaveTextContent('●', { exact: false });
    expect(screen.getByTestId('cal-mark-2026-09-13-yomtov')).toHaveTextContent('◆', { exact: false });
    expect(screen.getByTestId('cal-legend')).toBeTruthy();
  });

  it('opens today first, then the events and times of a tapped day with a link to the guide', async () => {
    await renderAt(MORNING);
    expect(screen.getByTestId('cal-day-sheet')).toHaveTextContent('Monday, September 14, 2026', { exact: false });
    expect(screen.getByTestId('cal-day-sheet')).toHaveTextContent('3 Tishrei 5787', { exact: false });
    expect(screen.getByTestId('cal-fast-kind')).toHaveTextContent('Minor fast', { exact: false });

    await fireEvent.press(screen.getByTestId('cal-day-2026-09-21'));
    const sheet = screen.getByTestId('cal-day-sheet');
    expect(sheet).toHaveTextContent('Yom Kippur', { exact: false });
    expect(screen.getByTestId('cal-fast-kind')).toHaveTextContent('Major fast', { exact: false });
    expect(screen.getByTestId('cal-fast-start')).toHaveTextContent(/Fast begins the evening before, at sunset \d{1,2}:\d{2}/);
    expect(screen.getByTestId('cal-fast-end')).toHaveTextContent(/Fast ends \d{1,2}:\d{2}/);
    expect(screen.getByTestId('cal-time-havdalah')).toHaveTextContent(/Havdalah \d{1,2}:\d{2}/);
    expect(screen.getByTestId('cal-link-yom-kippur')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('cal-day-2026-09-18'));
    expect(screen.getByTestId('cal-time-candles')).toHaveTextContent(/Candle lighting \d{1,2}:\d{2}/);

    await fireEvent.press(screen.getByTestId('cal-day-2026-09-19'));
    expect(screen.getByTestId('cal-parsha')).toHaveTextContent('Parashat Ha’azinu', { exact: false });
  });

  it('says so on a day with nothing on it', async () => {
    await renderAt(MORNING);
    await fireEvent.press(screen.getByTestId('cal-day-2026-09-16'));
    expect(screen.getByTestId('cal-day-empty')).toHaveTextContent('Nothing special on this day.', { exact: false });
  });

  it('moves the "today" day to the next Hebrew day after sunset', async () => {
    await renderAt(AFTER_SUNSET);
    expect(screen.getByTestId('cal-day-sheet')).toHaveTextContent('Tuesday, September 15, 2026', { exact: false });
    expect(screen.getByTestId('cal-day-sheet')).toHaveTextContent('4 Tishrei 5787', { exact: false });
  });

  it('navigates months, jumps back to today and switches to Hebrew months', async () => {
    await renderAt(MORNING);
    await fireEvent.press(screen.getByTestId('cal-next'));
    expect(screen.getByTestId('cal-title')).toHaveTextContent('October 2026', { exact: false });
    await fireEvent.press(screen.getByTestId('cal-prev'));
    await fireEvent.press(screen.getByTestId('cal-prev'));
    expect(screen.getByTestId('cal-title')).toHaveTextContent('August 2026', { exact: false });
    await fireEvent.press(screen.getByTestId('cal-today'));
    expect(screen.getByTestId('cal-title')).toHaveTextContent('September 2026', { exact: false });

    await fireEvent.press(screen.getByTestId('cal-mode-hebrew'));
    expect(screen.getByTestId('cal-title')).toHaveTextContent('Tishrei 5787', { exact: false });
    await fireEvent.press(screen.getByTestId('cal-next'));
    expect(screen.getByTestId('cal-title')).toHaveTextContent('Cheshvan 5787', { exact: false });
    await fireEvent.press(screen.getByTestId('cal-today'));
    expect(screen.getByTestId('cal-title')).toHaveTextContent('Tishrei 5787', { exact: false });
    await fireEvent.press(screen.getByTestId('cal-mode-civil'));
    expect(screen.getByTestId('cal-title')).toHaveTextContent('September 2026', { exact: false });
  });

  it('lists the next 60 days in the agenda', async () => {
    await renderAt(MORNING);
    await fireEvent.press(screen.getByTestId('cal-view-agenda'));
    expect(screen.getByTestId('cal-agenda')).toBeTruthy();
    expect(screen.queryByTestId('cal-grid')).toBeNull();
    expect(screen.getByTestId('cal-agenda-2026-09-14')).toHaveTextContent('Tzom Gedaliah', { exact: false });
    expect(screen.getByTestId('cal-agenda-2026-09-21')).toHaveTextContent('Yom Kippur', { exact: false });
    expect(screen.getByTestId('cal-agenda-2026-10-03')).toHaveTextContent('Shmini Atzeret', { exact: false });
    expect(screen.queryByTestId('cal-agenda-2026-09-16')).toBeNull();
    // 60 days from 14 Sep ends on 12 Nov.
    expect(screen.queryByTestId('cal-agenda-2026-11-13')).toBeNull();
  });

  it('asks for a location for the times but still shows the dates', async () => {
    useSettings.setState({ location: null });
    await renderAt(MORNING);
    expect(screen.getByTestId('cal-need-location')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('cal-day-2026-09-21'));
    expect(screen.getByTestId('cal-day-sheet')).toHaveTextContent('Yom Kippur', { exact: false });
    expect(screen.queryByTestId('cal-fast-end')).toBeNull();
    expect(screen.queryByTestId('cal-time-havdalah')).toBeNull();
  });

  it('works in Hebrew', async () => {
    await setLanguage('he');
    await renderAt(MORNING);
    expect(screen.getByTestId('cal-title')).toHaveTextContent(/2026/);
    expect(screen.getByTestId('cal-day-sheet')).toHaveTextContent('ג׳ תשרי תשפ״ז', { exact: false });
    expect(screen.getByTestId('cal-fast-kind')).toHaveTextContent('צום קטן', { exact: false });
    await fireEvent.press(screen.getByTestId('cal-mode-hebrew'));
    expect(screen.getByTestId('cal-title')).toHaveTextContent('תשרי', { exact: false });
  });
});

describe('calendar entry points', () => {
  beforeEach(async () => {
    useSettings.setState({ ...initialSettings, location: jerusalem, tradition: 'ashkenazi' }, true);
    await setLanguage('en');
  });

  afterEach(() => jest.useRealTimers());

  it('is reached from the Home header and from the top of Guide → Holidays', async () => {
    await renderAt(MORNING, <HomeScreen />);
    expect(screen.getByTestId('home-calendar-button')).toHaveTextContent('Calendar', { exact: false });
    expect(screen.getByTestId('home-compass-button')).toBeTruthy();
  });

  it('links from the holidays guide', async () => {
    await renderAt(MORNING, <HolidaysGuide />);
    expect(screen.getByTestId('holidays-calendar-link')).toHaveTextContent('Jewish calendar', { exact: false });
  });
});
