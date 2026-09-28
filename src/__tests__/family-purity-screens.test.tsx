import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import { Alert, AppState, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';

import SettingsScreen from '../../app/settings';
import FamilyPurityConverter from '../../app/family-purity/converter';
import FamilyPurityCustomsScreen from '../../app/family-purity/customs';
import FamilyPurityEntry from '../../app/family-purity/entry';
import FamilyPurityHistory from '../../app/family-purity/history';
import FamilyPurityHome from '../../app/family-purity/index';
import FamilyPurityIntro from '../../app/family-purity/intro';
import FamilyPurityLayout from '../../app/family-purity/_layout';
import FamilyPurityPrivacy from '../../app/family-purity/privacy';
import FamilyPurityReminders from '../../app/family-purity/reminders';
import { FamilyGate } from '../components/family/FamilyGate';
import { FamilyGuide } from '../components/FamilyGuide';
import { setLanguage } from '../i18n';
import { DEFAULT_CUSTOMS, type Entry } from '../lib/familyPurity';
import * as deviceLock from '../services/deviceLock';
import { useFamilyLock, useFamilyPurity } from '../state/familyPurity';
import { useSettings, type Location } from '../state/settings';
import { ThemeProvider } from '../theme/ThemeProvider';

// RN exports components as lazy getters, so the first render pays their cold-cache cost. Touch them
// at file load, outside the per-test timeout.
void [Pressable, ScrollView, Switch, Text, TextInput, View];
jest.setTimeout(30000);

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => {
  const { Text: MockText } = jest.requireActual('react-native');
  const Stack = Object.assign(({ children }: { children: unknown }) => children, { Screen: () => null });
  return {
    ...jest.requireActual('expo-router'),
    useLocalSearchParams: jest.fn(() => ({})),
    useRouter: () => mockRouter,
    Redirect: ({ href }: { href: string }) => <MockText testID="redirect">{href}</MockText>,
    Stack,
  };
});
jest.mock('expo-screen-capture', () => ({ usePreventScreenCapture: jest.fn() }));
jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'this-device-only',
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));
jest.mock('../services/deviceLock', () => ({
  authenticate: jest.fn(),
  hasDeviceLock: jest.fn(),
}));

const authenticate = jest.mocked(deviceLock.authenticate);
const hasDeviceLock = jest.mocked(deviceLock.hasDeviceLock);
const params = useLocalSearchParams as jest.Mock;

const NYC: Location = {
  name: 'New York',
  latitude: 40.7128,
  longitude: -74.006,
  timeZone: 'America/New_York',
  israel: false,
};
const JERUSALEM: Location = {
  name: 'Jerusalem',
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  israel: true,
};

// Sunday 10 Jan 2027, 10:00 in New York.
const NOW = new Date('2027-01-10T15:00:00Z');
// Day 1 Sat 2027-01-02, hefsek Fri 2027-01-08, so the mikveh night is the evening of Fri 2027-01-15 (Shabbat).
const ENTRY: Entry = {
  id: 'e1',
  createdAt: '2027-01-02T00:00:00.000Z',
  dayOne: '2027-01-02',
  hefsek: '2027-01-08',
  customsSnapshot: DEFAULT_CUSTOMS,
};

const initialSettings = useSettings.getState();
const initialStore = useFamilyPurity.getState();
const initialLock = useFamilyLock.getState();

function open(over: Partial<ReturnType<typeof useFamilyPurity.getState>> = {}) {
  useSettings.setState({ familyPurityEnabled: true, location: NYC });
  useFamilyPurity.setState({ loaded: true, introSeen: true, ...over });
}

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  jest.clearAllMocks();
  useSettings.setState(initialSettings, true);
  useFamilyPurity.setState({ ...initialStore, loaded: false }, true);
  useFamilyLock.setState({ ...initialLock, unlocked: false, backgroundedAt: null }, true);
  params.mockReturnValue({});
  authenticate.mockResolvedValue('success');
  hasDeviceLock.mockResolvedValue(true);
  await setLanguage('en');
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('the Settings switch', () => {
  it('is off by default and shows nothing else of the helper', async () => {
    await render(<SettingsScreen />);
    expect(screen.getByTestId('family-purity-switch').props.value).toBe(false);
    expect(screen.getByText('We are married: turn on family purity features')).toBeTruthy();
    expect(screen.queryByTestId('family-purity-delete')).toBeNull();
    expect(screen.queryByText('Delete family purity data')).toBeNull();
  });

  it('asks for confirmation before turning on', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<SettingsScreen />);
    await fireEvent(screen.getByTestId('family-purity-switch'), 'valueChange', true);
    expect(alert).toHaveBeenCalledWith('Turn on family purity features?', expect.stringContaining('does not give halachic rulings'), expect.any(Array));
    // Nothing changes until the user confirms.
    expect(useSettings.getState().familyPurityEnabled).toBe(false);
    const buttons = alert.mock.calls[0][2]!;
    expect(buttons.map((b) => b.text)).toEqual(['Not now', 'Turn on']);
    await act(async () => buttons[1].onPress?.());
    expect(useSettings.getState().familyPurityEnabled).toBe(true);
    expect(screen.getByTestId('family-purity-delete')).toBeTruthy();
  });

  it('turning off can keep the saved dates or delete them', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const deleteAll = jest.spyOn(useFamilyPurity.getState(), 'deleteAll').mockResolvedValue();
    open({ entries: [ENTRY] });
    await render(<SettingsScreen />);
    await fireEvent(screen.getByTestId('family-purity-switch'), 'valueChange', false);
    const buttons = alert.mock.calls[0][2]!;
    expect(buttons.map((b) => b.text)).toEqual(['Cancel', 'Just hide', 'Delete and hide']);

    await act(async () => buttons[1].onPress?.());
    expect(useSettings.getState().familyPurityEnabled).toBe(false);
    expect(deleteAll).not.toHaveBeenCalled();
    expect(useFamilyPurity.getState().entries).toHaveLength(1);

    await act(async () => useSettings.setState({ familyPurityEnabled: true }));
    await act(async () => buttons[2].onPress?.());
    expect(deleteAll).toHaveBeenCalledTimes(1);
    expect(useSettings.getState().familyPurityEnabled).toBe(false);
  });

  it('offers a one-tap delete that asks once more', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const deleteAll = jest.spyOn(useFamilyPurity.getState(), 'deleteAll').mockResolvedValue();
    open();
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('family-purity-delete'));
    expect(alert).toHaveBeenCalledWith('Delete everything?', 'Delete everything? This cannot be undone.', expect.any(Array));
    await act(async () => alert.mock.calls[0][2]![1].onPress?.());
    expect(deleteAll).toHaveBeenCalled();
  });
});

describe('gating: nothing reachable while off', () => {
  it('has no Guide entry card while off, and one while on', async () => {
    await render(<FamilyGuide />);
    expect(screen.queryByTestId('family-private-card')).toBeNull();
    expect(screen.queryByTestId('open-family-purity')).toBeNull();
    await act(async () => useSettings.setState({ familyPurityEnabled: true }));
    expect(screen.getByTestId('family-private-card')).toBeTruthy();
    expect(screen.getByTestId('open-family-purity')).toBeTruthy();
  });

  it('redirects every private route to the Guide while off', async () => {
    useFamilyPurity.setState({ loaded: true, introSeen: true, entries: [ENTRY] });
    await render(<FamilyPurityLayout />);
    expect(screen.getByTestId('redirect')).toHaveTextContent('/guide');
    expect(screen.queryByTestId('fp-home')).toBeNull();
  });

  it('shows the gate children only while on', async () => {
    open();
    await render(
      <FamilyGate>
        <Text testID="child">inside</Text>
      </FamilyGate>,
    );
    expect(screen.getByTestId('child')).toBeTruthy();
    await act(async () => useSettings.setState({ familyPurityEnabled: false }));
    expect(screen.queryByTestId('child')).toBeNull();
    expect(screen.getByTestId('redirect')).toBeTruthy();
  });
});

describe('the lock', () => {
  const gate = (
    <FamilyGate>
      <Text testID="child">inside</Text>
    </FamilyGate>
  );

  it('blocks the children until authentication succeeds, and retries after a failure', async () => {
    open({ lockEnabled: true });
    authenticate.mockResolvedValueOnce('failed');
    await render(gate);
    expect(await screen.findByTestId('fp-lock-retry')).toBeTruthy();
    expect(screen.queryByTestId('child')).toBeNull();
    expect(screen.getByText('Locked')).toBeTruthy();

    authenticate.mockResolvedValueOnce('success');
    await fireEvent.press(screen.getByTestId('fp-lock-retry'));
    expect(await screen.findByTestId('child')).toBeTruthy();
    expect(useFamilyLock.getState().unlocked).toBe(true);
  });

  it('goes back to the Guide from the locked screen', async () => {
    open({ lockEnabled: true });
    authenticate.mockResolvedValueOnce('failed');
    await render(gate);
    await fireEvent.press(await screen.findByTestId('fp-lock-back'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/guide');
  });

  it('lets the user in when the phone has no screen lock', async () => {
    open({ lockEnabled: true });
    authenticate.mockResolvedValueOnce('noDeviceLock');
    await render(gate);
    expect(await screen.findByTestId('child')).toBeTruthy();
  });

  it('does not ask for anything when the lock is off', async () => {
    open({ lockEnabled: false });
    await render(gate);
    expect(screen.getByTestId('child')).toBeTruthy();
    expect(authenticate).not.toHaveBeenCalled();
  });

  it('covers the screen whenever the app is not active, and re-locks after more than a minute away', async () => {
    let onChange: (state: string) => void = () => {};
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, fn) => {
      onChange = fn as (state: string) => void;
      return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
    });
    open({ lockEnabled: true });
    useFamilyLock.setState({ unlocked: true });
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(1_000_000);
    await render(gate);
    expect(screen.queryByTestId('fp-cover')).toBeNull();

    await act(async () => onChange('inactive'));
    expect(screen.getByTestId('fp-cover')).toBeTruthy();
    await act(async () => onChange('active'));
    expect(screen.queryByTestId('fp-cover')).toBeNull();
    expect(useFamilyLock.getState().unlocked).toBe(true);

    await act(async () => onChange('background'));
    expect(screen.getByTestId('fp-cover')).toBeTruthy();
    now.mockReturnValue(1_000_000 + 61_000);
    authenticate.mockResolvedValue('failed');
    await act(async () => onChange('active'));
    expect(useFamilyLock.getState().unlocked).toBe(false);
    expect(await screen.findByTestId('fp-lock')).toBeTruthy();
    expect(screen.queryByTestId('child')).toBeNull();
  });

  it('stays unlocked after a short trip to the background', async () => {
    let onChange: (state: string) => void = () => {};
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, fn) => {
      onChange = fn as (state: string) => void;
      return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
    });
    open({ lockEnabled: true });
    useFamilyLock.setState({ unlocked: true });
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(5_000);
    await render(gate);
    await act(async () => onChange('background'));
    now.mockReturnValue(5_000 + 30_000);
    await act(async () => onChange('active'));
    expect(screen.getByTestId('child')).toBeTruthy();
  });
});

describe('the lock switches', () => {
  it('turns the lock on from the Privacy screen when the phone has a screen lock', async () => {
    open();
    await render(<FamilyPurityPrivacy />);
    await fireEvent.press(screen.getByTestId('fp-lock-on'));
    expect(useFamilyPurity.getState().lockEnabled).toBe(true);
  });

  it('says so and keeps the lock off when the phone has no screen lock', async () => {
    hasDeviceLock.mockResolvedValue(false);
    open();
    await render(<FamilyPurityPrivacy />);
    await fireEvent.press(screen.getByTestId('fp-lock-on'));
    expect(await screen.findByTestId('fp-no-device-lock')).toBeTruthy();
    expect(useFamilyPurity.getState().lockEnabled).toBe(false);
  });
});

describe('intro and home', () => {
  it('sends a first visit to the responsible-use screen', async () => {
    open({ introSeen: false });
    await render(<FamilyPurityHome />);
    expect(screen.getByTestId('redirect')).toHaveTextContent('/family-purity/intro');
  });

  it('shows the intro with the lock offer, and marks it as seen', async () => {
    open({ introSeen: false });
    await render(<FamilyPurityIntro />);
    expect(screen.getByText('A private helper, not a rabbi')).toBeTruthy();
    expect(screen.getByText(/Asking is part of the mitzvah/)).toBeTruthy();
    expect(screen.getByTestId('fp-intro-lock-on')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('fp-understand'));
    expect(useFamilyPurity.getState().introSeen).toBe(true);
    expect(mockRouter.replace).toHaveBeenCalledWith('/family-purity');
  });

  it('shows an empty state without an entry', async () => {
    open();
    await render(<FamilyPurityHome />);
    expect(screen.getByTestId('fp-empty')).toBeTruthy();
    expect(screen.getByTestId('fp-disclaimer')).toHaveTextContent(/Ask your rabbi or yoetzet halacha/);
    expect(screen.queryByTestId('fp-summary')).toBeNull();
  });

  it('shows dates from the entry, with the source tags and calendar facts only', async () => {
    open({ entries: [ENTRY] });
    await render(<FamilyPurityHome />);
    expect(screen.getByTestId('fp-day-count')).toHaveTextContent('Day 9 since the date you entered');
    expect(screen.getByTestId('fp-earliest')).toHaveTextContent(/The earliest day from your numbers \(5 days\)/);
    expect(screen.getByTestId('fp-mikveh')).toHaveTextContent(/Based on the hefsek date you entered and a count of 7/);
    expect(screen.getByTestId('fp-night-from')).toHaveTextContent(/your setting: nightfall/);
    expect(screen.getByTestId('fp-rest-night')).toHaveTextContent(
      'Shabbat. This night falls on Shabbat or Yom Tov. Please ask your rabbi or yoetzet how to proceed.',
    );
    // Day 1 is Saturday; the earliest day (Wed 6 Jan) is an ordinary day.
    expect(screen.queryByTestId('fp-earliest-rest')).toBeNull();
    expect(screen.getByTestId('fp-disclaimer')).toBeTruthy();
  });

  it('never gives a status, whatever the dates', async () => {
    open({ entries: [ENTRY] });
    await render(<FamilyPurityHome />);
    expect(screen.queryByText(/\b(tahor|tamei|permitted|forbidden|late|overdue|missed)\b/i)).toBeNull();
  });

  it('links to the menu screens and the delete-all action', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    open();
    await render(<FamilyPurityHome />);
    for (const id of ['customs', 'converter', 'reminders', 'history', 'privacy', 'intro']) {
      expect(screen.getByTestId(`fp-menu-${id}`)).toBeTruthy();
    }
    await fireEvent.press(screen.getByTestId('fp-delete-all'));
    expect(alert).toHaveBeenCalled();
  });

  it('renders in Hebrew and in dark mode', async () => {
    await setLanguage('he');
    useSettings.setState({ themePref: 'dark' });
    open({ entries: [ENTRY] });
    await render(
      <ThemeProvider>
        <FamilyPurityHome />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('fp-day-count')).toHaveTextContent('יום 9 מהתאריך שהזנתם');
    expect(screen.getByTestId('fp-disclaimer')).toHaveTextContent('תאריכים בלבד. לא פסיקת הלכה. שאלו את הרב או את היועצת.');
    expect(screen.getByTestId('fp-rest-night')).toHaveTextContent(/שאלו את הרב|אנא שאלו/);
    await act(async () => setLanguage('en'));
  });
});

describe('adding dates', () => {
  it('saves a plain entry with the current customs', async () => {
    open({ customs: { ...DEFAULT_CUSTOMS, cleanDays: 6 } });
    await render(<FamilyPurityEntry />);
    await fireEvent.changeText(screen.getByTestId('fp-day-one-input'), '2027-01-04');
    await fireEvent.changeText(screen.getByTestId('fp-hefsek-input'), '2027-01-08');
    expect(screen.getByTestId('fp-summary')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('fp-save'));
    const [saved] = useFamilyPurity.getState().entries;
    expect(saved).toMatchObject({ dayOne: '2027-01-04', hefsek: '2027-01-08' });
    expect(saved.customsSnapshot.cleanDays).toBe(6);
    expect(saved.id).toMatch(/^[a-z0-9]{8}$/);
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('steps a date with the buttons and shows its Hebrew date', async () => {
    open();
    await render(<FamilyPurityEntry />);
    expect(screen.getByTestId('fp-day-one-input')).toHaveDisplayValue('2027-01-10');
    await fireEvent.press(screen.getByTestId('fp-day-one-next-day'));
    expect(screen.getByTestId('fp-day-one-input')).toHaveDisplayValue('2027-01-11');
    expect(screen.getByText(/Hebrew date: 3 Sh'vat 5787/)).toBeTruthy();
  });

  it('blocks saving in twilight until the user picks a day', async () => {
    useSettings.setState({ familyPurityEnabled: true, location: JERUSALEM });
    useFamilyPurity.setState({ loaded: true, introSeen: true });
    await render(<FamilyPurityEntry />);
    await fireEvent.changeText(screen.getByTestId('fp-day-one-input'), '2028-02-29');
    await fireEvent(screen.getByTestId('fp-after-dark'), 'valueChange', true);
    await fireEvent.changeText(screen.getByTestId('fp-time'), '17:37');

    expect(screen.getByTestId('fp-twilight')).toBeTruthy();
    expect(screen.getByTestId('fp-save')).toBeDisabled();
    expect(screen.getByTestId('fp-need-choice')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('fp-choice-2028-03-01'));
    expect(screen.getByTestId('fp-save')).toBeEnabled();
    await fireEvent.press(screen.getByTestId('fp-save'));
    const [saved] = useFamilyPurity.getState().entries;
    expect(saved.dayOne).toBe('2028-03-01');
    expect(saved.dayOneMoment).toMatchObject({ classified: 'twilight', userChoseNextDay: true });
  });

  it('moves day 1 to the next date after nightfall', async () => {
    useSettings.setState({ familyPurityEnabled: true, location: JERUSALEM });
    useFamilyPurity.setState({ loaded: true, introSeen: true });
    await render(<FamilyPurityEntry />);
    await fireEvent.changeText(screen.getByTestId('fp-day-one-input'), '2028-02-29');
    await fireEvent(screen.getByTestId('fp-after-dark'), 'valueChange', true);
    await fireEvent.changeText(screen.getByTestId('fp-time'), '19:00');
    expect(screen.getByTestId('fp-converted')).toHaveTextContent(/after nightfall, so the Hebrew day is .*Mar 1, 2028/);
    await fireEvent.press(screen.getByTestId('fp-save'));
    expect(useFamilyPurity.getState().entries[0].dayOne).toBe('2028-03-01');
  });

  it('does not save without a valid date', async () => {
    open();
    await render(<FamilyPurityEntry />);
    await fireEvent.changeText(screen.getByTestId('fp-day-one-input'), '2027-13-40');
    expect(screen.getByTestId('fp-save')).toBeDisabled();
    expect(screen.getByText('That date is not valid.')).toBeTruthy();
  });

  it('edits an existing entry and refreshes it to the current customs', async () => {
    params.mockReturnValue({ id: 'e1' });
    open({ entries: [ENTRY], customs: { ...DEFAULT_CUSTOMS, cleanDays: 8 } });
    await render(<FamilyPurityEntry />);
    expect(screen.getByTestId('fp-hefsek-input')).toHaveDisplayValue('2027-01-08');
    await fireEvent.press(screen.getByTestId('fp-save'));
    const entries = useFamilyPurity.getState().entries;
    expect(entries).toHaveLength(1);
    expect(entries[0].id).toBe('e1');
    expect(entries[0].customsSnapshot.cleanDays).toBe(8);
  });
});

describe('date converter', () => {
  it('is not reachable while the Settings switch is off', async () => {
    useSettings.setState({ familyPurityEnabled: false, location: NYC });
    useFamilyPurity.setState({ loaded: true, introSeen: true });
    await render(
      <FamilyGate>
        <FamilyPurityConverter />
      </FamilyGate>,
    );
    expect(screen.queryByTestId('fp-converter')).toBeNull();
    expect(screen.getByTestId('redirect')).toHaveTextContent('/guide');
  });

  it('converts a civil date to its Hebrew date and notes when the Hebrew day starts', async () => {
    open();
    await render(<FamilyPurityConverter />);
    await fireEvent.changeText(screen.getByTestId('fp-conv-civil-input'), '2027-03-05');
    expect(screen.getByTestId('fp-conv-result')).toHaveTextContent(/Mar 5, 2027 is 26 Adar I 5787/);
    expect(screen.getByText(/starts at nightfall the evening before, on .*Mar 4, 2027/)).toBeTruthy();
  });

  it('moves to the next Hebrew date after nightfall', async () => {
    useSettings.setState({ familyPurityEnabled: true, location: JERUSALEM });
    useFamilyPurity.setState({ loaded: true, introSeen: true });
    await render(<FamilyPurityConverter />);
    await fireEvent.changeText(screen.getByTestId('fp-conv-civil-input'), '2028-02-29');
    await fireEvent(screen.getByTestId('fp-conv-after-dark'), 'valueChange', true);
    await fireEvent.changeText(screen.getByTestId('fp-conv-time'), '19:00');
    expect(screen.getByTestId('fp-conv-result')).toHaveTextContent(/After nightfall on .*Feb 29, 2028 the Hebrew date is 3 Adar 5788/);
  });

  it('never picks a day between sunset and nightfall', async () => {
    useSettings.setState({ familyPurityEnabled: true, location: JERUSALEM });
    useFamilyPurity.setState({ loaded: true, introSeen: true });
    await render(<FamilyPurityConverter />);
    await fireEvent.changeText(screen.getByTestId('fp-conv-civil-input'), '2028-02-29');
    await fireEvent(screen.getByTestId('fp-conv-after-dark'), 'valueChange', true);
    await fireEvent.changeText(screen.getByTestId('fp-conv-time'), '17:37');
    expect(screen.getByTestId('fp-conv-twilight')).toHaveTextContent(/Ask your rabbi which day counts/);
    expect(screen.getByTestId('fp-conv-option-2028-02-29')).toBeTruthy();
    expect(screen.getByTestId('fp-conv-option-2028-03-01')).toBeTruthy();
    expect(screen.queryByTestId('fp-conv-result')).toBeNull();
  });

  it('converts a Hebrew date to a civil date, and says when it does not exist', async () => {
    open();
    await render(<FamilyPurityConverter />);
    await fireEvent.press(screen.getByTestId('fp-conv-mode-hebrew'));
    await fireEvent.changeText(screen.getByTestId('fp-conv-year'), '5787');
    await fireEvent.press(screen.getByTestId('fp-conv-month-7'));
    await fireEvent.press(screen.getByTestId('fp-conv-day-minus'));
    for (let i = 0; i < 40; i++) await fireEvent.press(screen.getByTestId('fp-conv-day-minus'));
    expect(screen.getByTestId('fp-conv-result')).toHaveTextContent(/1 Tishrei 5787 is .*Sep 12, 2026/);
    await fireEvent.changeText(screen.getByTestId('fp-conv-year'), '57');
    expect(screen.getByTestId('fp-conv-invalid')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('fp-conv-year'), '5787');
    await fireEvent.press(screen.getByTestId('fp-conv-month-2'));
    for (let i = 0; i < 30; i++) await fireEvent.press(screen.getByTestId('fp-conv-day-plus'));
    expect(screen.getByTestId('fp-conv-invalid')).toBeTruthy();
  });

  it('stores nothing', async () => {
    open();
    const before = useFamilyPurity.getState();
    await render(<FamilyPurityConverter />);
    await fireEvent.changeText(screen.getByTestId('fp-conv-civil-input'), '2027-03-05');
    const after = useFamilyPurity.getState();
    expect(after.entries).toEqual(before.entries);
    expect(after.customs).toEqual(before.customs);
  });
});

describe('customs, reminders, history', () => {
  it('changes the numbers and the nightfall setting', async () => {
    open();
    await render(<FamilyPurityCustomsScreen />);
    expect(screen.getByTestId('fp-count-days-value')).toHaveTextContent('7');
    await fireEvent.press(screen.getByTestId('fp-count-days-plus'));
    await fireEvent.press(screen.getByTestId('fp-min-days-minus'));
    await fireEvent.press(screen.getByTestId('fp-boundary-minutesAfterSunset'));
    const c = useFamilyPurity.getState().customs;
    expect(c).toMatchObject({ cleanDays: 8, minNiddahDays: 4, nightBoundary: { kind: 'minutesAfterSunset', minutes: 72 } });
    expect(screen.getByTestId('fp-boundary-minutes-value')).toHaveTextContent('72');
    await fireEvent.press(screen.getByTestId('fp-customs-reset'));
    expect(useFamilyPurity.getState().customs).toEqual(DEFAULT_CUSTOMS);
    expect(screen.getByText(/If unsure, ask/)).toBeTruthy();
  });

  it('has three reminders, all off until turned on', async () => {
    open();
    await render(<FamilyPurityReminders />);
    expect(useFamilyPurity.getState().reminders.every((r) => !r.enabled)).toBe(true);
    expect(screen.getByText(/You have a private reminder/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('fp-reminder-mikvehNight-enabled-on'));
    await fireEvent.press(screen.getByTestId('fp-reminder-mikvehNight-days-1'));
    expect(useFamilyPurity.getState().reminders.find((r) => r.id === 'mikvehNight')).toMatchObject({ enabled: true, daysBefore: 1 });
    await fireEvent.changeText(screen.getByTestId('fp-reminder-mikvehNight-time'), '16:30');
    expect(useFamilyPurity.getState().reminders.find((r) => r.id === 'mikvehNight')!.at).toEqual({ type: 'clock', hhmm: '16:30' });
  });

  it('lists entries and deletes one after confirming', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    open({ entries: [ENTRY] });
    await render(<FamilyPurityHistory />);
    expect(screen.getByTestId('fp-history-e1')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('fp-history-remove-e1'));
    await act(async () => alert.mock.calls[0][2]![1].onPress?.());
    expect(useFamilyPurity.getState().entries).toEqual([]);
  });

  it.each([
    ['home', FamilyPurityHome],
    ['intro', FamilyPurityIntro],
    ['entry', FamilyPurityEntry],
    ['customs', FamilyPurityCustomsScreen],
    ['converter', FamilyPurityConverter],
    ['reminders', FamilyPurityReminders],
    ['history', FamilyPurityHistory],
    ['privacy', FamilyPurityPrivacy],
  ])('carries the ask-your-rabbi line on the %s screen', async (_name, Screen) => {
    open({ entries: [ENTRY] });
    await render(<Screen />);
    expect(screen.getByTestId('fp-disclaimer')).toHaveTextContent(/Ask your rabbi or yoetzet halacha/);
  });
});
