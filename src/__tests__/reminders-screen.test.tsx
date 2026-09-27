import { fireEvent, render, screen } from '@testing-library/react-native';

import RemindersScreen from '../../app/reminders';
import { setLanguage } from '../i18n';
import { useNotificationPrefs } from '../state/notifications';

const initial = useNotificationPrefs.getState();
const reminder = (id: string) =>
  useNotificationPrefs.getState().prefs.reminders.find((r) => r.id === id)!;

describe('RemindersScreen', () => {
  beforeEach(async () => {
    useNotificationPrefs.setState(initial, true);
    await setLanguage('en');
  });

  it('says nothing is sent on Shabbat or Yom Tov', async () => {
    await render(<RemindersScreen />);
    expect(screen.getByTestId('reminders-shabbat-note')).toHaveTextContent(/Shabbat or Yom Tov/);
  });

  it('toggles a reminder and its days', async () => {
    await render(<RemindersScreen />);
    await fireEvent.press(screen.getByTestId('mincha-day-6'));
    expect(reminder('mincha').days).toEqual([0, 1, 2, 3, 4, 5]);
    await fireEvent(screen.getByTestId('mincha-enabled'), 'valueChange', false);
    expect(reminder('mincha').enabled).toBe(false);
  });

  it('switches to a clock time and only saves valid times', async () => {
    await render(<RemindersScreen />);
    await fireEvent.press(screen.getByTestId('shacharit-mode-clock'));
    expect(reminder('shacharit').at).toEqual({ type: 'clock', hhmm: '08:00' });
    await fireEvent.changeText(screen.getByTestId('shacharit-clock'), '25:00');
    expect(screen.getByTestId('shacharit-clock-error')).toBeTruthy();
    expect(reminder('shacharit').at).toEqual({ type: 'clock', hhmm: '08:00' });
    await fireEvent.changeText(screen.getByTestId('shacharit-clock'), '6:45');
    expect(reminder('shacharit').at).toEqual({ type: 'clock', hhmm: '06:45' });
  });

  it('sets a zman and offset, and minutes before candle lighting', async () => {
    await render(<RemindersScreen />);
    await fireEvent.press(screen.getByTestId('maariv-zman-sunset'));
    await fireEvent.changeText(screen.getByTestId('maariv-offset'), '-5');
    expect(reminder('maariv').at).toEqual({ type: 'zman', zman: 'sunset', offsetMinutes: -5 });
    await fireEvent.changeText(screen.getByTestId('preShabbat-offset'), '90');
    expect(reminder('preShabbat').at).toMatchObject({ type: 'zman', offsetMinutes: -90 });
  });

  it('sets quiet hours', async () => {
    await render(<RemindersScreen />);
    await fireEvent(screen.getByTestId('quiet-enabled'), 'valueChange', true);
    await fireEvent.changeText(screen.getByTestId('quiet-start'), '23:00');
    expect(useNotificationPrefs.getState().prefs.quietHours).toEqual({
      start: '23:00',
      end: '07:00',
    });
  });
});
