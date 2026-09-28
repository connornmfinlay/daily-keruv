import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import HomeChecklistScreen from '../../app/home-checklist';
import { FamilyGuide } from '../components/FamilyGuide';
import { setLanguage } from '../i18n';
import { homeChecklistItemIds } from '../lib/homeChecklist';
import { useHomeChecklist } from '../state/homeChecklist';
import { useSettings } from '../state/settings';
import { useStreak } from '../state/streak';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success' },
}));

const initialSettings = useSettings.getState();
const initialChecklist = useHomeChecklist.getState();
const initialStreak = useStreak.getState();

beforeEach(async () => {
  useSettings.setState({ ...initialSettings, tradition: 'ashkenazi' }, true);
  useHomeChecklist.setState(initialChecklist, true);
  jest.mocked(Haptics.impactAsync).mockClear();
  await setLanguage('en');
});

describe('Family guide card', () => {
  it('shows the home checklist card first, with the count', async () => {
    await render(<FamilyGuide />);
    expect(screen.getByText('Home checklist')).toBeTruthy();
    expect(screen.getByTestId('home-checklist-card-progress')).toHaveTextContent(/^0 of \d+ gathered$/);
    expect(screen.getByTestId('open-home-checklist')).toBeTruthy();
  });

  it('reflects ticks made on the checklist screen', async () => {
    useHomeChecklist.getState().toggle('menorah');
    await render(<FamilyGuide />);
    expect(screen.getByTestId('home-checklist-card-progress')).toHaveTextContent(/^1 of/);
  });
});

describe('Home checklist screen', () => {
  it('shows the groups with a reason for each item and nothing ticked', async () => {
    await render(<HomeChecklistScreen />);
    expect(screen.getByTestId('home-checklist-progress')).toHaveTextContent(/^0 of \d+ gathered$/);
    for (const id of ['doorposts', 'shabbat', 'kitchen', 'holidays', 'tzedakah', 'books']) {
      expect(screen.getByTestId(`home-group-${id}`)).toBeTruthy();
    }
    expect(screen.getByTestId('home-item-menorah')).toHaveTextContent(/A Chanukah menorah/);
    expect(screen.getByTestId('home-item-menorah')).toHaveTextContent(/For lighting the Chanukah lights/);
    expect(screen.getByTestId('home-item-menorah').props.accessibilityState.checked).toBe(false);
    expect(screen.getByTestId('home-link-kashrut-meat-and-dairy')).toBeTruthy();
  });

  it('shows only the siddur for the chosen tradition', async () => {
    await render(<HomeChecklistScreen />);
    expect(screen.getByTestId('home-item-siddur-ashkenaz')).toBeTruthy();
    expect(screen.queryByTestId('home-item-siddur-mizrach')).toBeNull();
  });

  it('ticks and unticks items, updating the count, without awarding XP', async () => {
    await render(<HomeChecklistScreen />);
    await fireEvent.press(screen.getByTestId('home-item-mezuzot'));
    expect(screen.getByTestId('home-item-mezuzot').props.accessibilityState.checked).toBe(true);
    expect(screen.getByTestId('home-checklist-progress')).toHaveTextContent(/^1 of \d+ gathered$/);
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByTestId('home-item-mezuzot'));
    expect(screen.getByTestId('home-checklist-progress')).toHaveTextContent(/^0 of/);
    expect(useStreak.getState()).toEqual(initialStreak);
  });

  it('celebrates gently once everything is ticked', async () => {
    await render(<HomeChecklistScreen />);
    for (const id of homeChecklistItemIds('ashkenazi')) await fireEvent.press(screen.getByTestId(`home-item-${id}`));
    expect(screen.getByTestId('home-checklist-progress')).toHaveTextContent('Everything on the list is gathered. Enjoy your home!');
  });

  it('is shown in Hebrew', async () => {
    await setLanguage('he');
    useSettings.setState({ language: 'he' });
    await render(<HomeChecklistScreen />);
    expect(screen.getByTestId('home-item-menorah')).toHaveTextContent(/^חנוכייה/);
    expect(screen.getByTestId('home-checklist-progress')).toHaveTextContent(/נאספו$/);
  });
});
