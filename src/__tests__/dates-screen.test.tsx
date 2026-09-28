import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import DatesScreen from '../../app/dates';
import SettingsScreen from '../../app/settings';
import { setLanguage } from '../i18n';
import { monthGrid } from '../lib/jewishCalendar';
import { personalCalendarHook } from '../lib/personalDates';
import { usePersonalDates } from '../state/personalDates';
import { useSettings } from '../state/settings';

const initialDates = usePersonalDates.getState();
const initialSettings = useSettings.getState();

beforeEach(async () => {
  usePersonalDates.setState(initialDates, true);
  useSettings.setState(initialSettings, true);
  await setLanguage('en');
});

describe('DatesScreen', () => {
  it('starts empty and states that dates stay on the device', async () => {
    await render(<DatesScreen />);
    expect(screen.getByTestId('dates-empty')).toBeTruthy();
    expect(screen.getByText(/stay on this device only/)).toBeTruthy();
  });

  it('adds a yahrzeit from a civil date and shows the next date', async () => {
    await render(<DatesScreen />);
    await fireEvent.press(screen.getByTestId('dates-add'));
    await fireEvent.changeText(screen.getByTestId('dates-name'), 'Grandma Sarah');
    await fireEvent.changeText(screen.getByTestId('dates-year'), '2020');
    await fireEvent.changeText(screen.getByTestId('dates-month'), '3');
    await fireEvent.changeText(screen.getByTestId('dates-day'), '26');
    // 2020-03-26 was 1 Nisan 5780.
    expect(screen.getByTestId('dates-preview')).toHaveTextContent(/1 Nisan 5780/);
    await fireEvent.press(screen.getByTestId('dates-save'));

    const [entry] = usePersonalDates.getState().entries;
    expect(entry).toMatchObject({
      name: 'Grandma Sarah',
      kind: 'yahrzeit',
      hebrew: { year: 5780, month: 1, day: 1 },
      civil: '2020-03-26',
    });
    expect(screen.getByTestId(`dates-next-${entry.id}`)).toHaveTextContent(/Nisan/);
    expect(screen.getByTestId('dates-info')).toBeTruthy();
  });

  it('rejects a date that does not exist and a blank name', async () => {
    await render(<DatesScreen />);
    await fireEvent.press(screen.getByTestId('dates-add'));
    await fireEvent.press(screen.getByTestId('dates-save'));
    expect(screen.getByTestId('dates-error')).toHaveTextContent(/enter a name/);
    await fireEvent.changeText(screen.getByTestId('dates-name'), 'X');
    await fireEvent.changeText(screen.getByTestId('dates-year'), '2021');
    await fireEvent.changeText(screen.getByTestId('dates-month'), '2');
    await fireEvent.changeText(screen.getByTestId('dates-day'), '30');
    await fireEvent.press(screen.getByTestId('dates-save'));
    expect(screen.getByTestId('dates-error')).toHaveTextContent(/does not exist/);
    expect(usePersonalDates.getState().entries).toEqual([]);
  });

  it('adds a birthday from a Hebrew date, then edits and deletes it', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      buttons?.find((b) => b.style === 'destructive')?.onPress?.();
    });
    await render(<DatesScreen />);
    await fireEvent.press(screen.getByTestId('dates-add'));
    await fireEvent.changeText(screen.getByTestId('dates-name'), 'Dana');
    await fireEvent.press(screen.getByTestId('dates-kind-birthday'));
    await fireEvent.press(screen.getByTestId('dates-mode-hebrew'));
    await fireEvent.changeText(screen.getByTestId('dates-year'), '5785');
    await fireEvent.press(screen.getByTestId('dates-hmonth-2'));
    await fireEvent.changeText(screen.getByTestId('dates-day'), '29');
    await fireEvent.press(screen.getByTestId('dates-save'));
    const [entry] = usePersonalDates.getState().entries;
    expect(entry).toMatchObject({ kind: 'birthday', hebrew: { year: 5785, month: 2, day: 29 } });

    await fireEvent.press(screen.getByTestId(`dates-edit-${entry.id}`));
    await fireEvent.changeText(screen.getByTestId('dates-name'), 'Dana B');
    await fireEvent.press(screen.getByTestId('dates-save'));
    expect(usePersonalDates.getState().entries[0].name).toBe('Dana B');

    await fireEvent.press(screen.getByTestId(`dates-delete-${entry.id}`));
    expect(usePersonalDates.getState().entries).toEqual([]);
    alert.mockRestore();
  });

  it('keeps names out of notifications by default and can be switched', async () => {
    await render(<DatesScreen />);
    expect(usePersonalDates.getState().genericNotifications).toBe(true);
    await fireEvent(screen.getByTestId('dates-generic'), 'valueChange', false);
    expect(usePersonalDates.getState().genericNotifications).toBe(false);
  });

  it('shows the tradition-aware note and is bilingual', async () => {
    useSettings.setState({ tradition: 'sephardi' });
    await setLanguage('he');
    await render(<DatesScreen />);
    expect(screen.getByTestId('dates-info-tradition')).toHaveTextContent(/ספרדיות/);
    expect(screen.getByText('הוספת תאריך')).toBeTruthy();
  });

  it('is reachable from Settings', async () => {
    await render(<SettingsScreen />);
    expect(screen.getByTestId('open-dates')).toBeTruthy();
  });
});

describe('calendar integration', () => {
  it('shows saved dates in the month grid through the personal hook', () => {
    const hook = personalCalendarHook([
      { id: 'p1', name: 'Sarah', kind: 'yahrzeit', hebrew: { year: 5780, month: 1, day: 1 } },
    ]);
    const grid = monthGrid(2021, 3, {
      loc: { latitude: 31.778, longitude: 35.235, timeZone: 'Asia/Jerusalem', israel: true, name: 'J' },
      candleLightingMinutes: 18,
      havdalahMinutes: 0,
      personal: hook,
    });
    const day = grid.weeks.flat().find((d) => d.date === '2021-03-14');
    expect(day?.events.some((e) => e.type === 'personal' && e.en === 'Yahrzeit: Sarah')).toBe(true);
  });
});
