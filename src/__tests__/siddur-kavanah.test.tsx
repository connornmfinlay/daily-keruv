import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import { SiddurReader } from '../components/siddur/SiddurReader';
import { setLanguage } from '../i18n';
import { foundationsPath } from '../lib/kavanah';
import { lessonsForSection } from '../lib/kavanahNotes';
import { XP_RULES } from '../lib/progress';
import type { ServiceId } from '../lib/siddur';
import { civilDay } from '../lib/time';
import fixture from '../lib/__tests__/fixtures/sefaria-sample-ashkenaz.json';
import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';
import { useSiddur } from '../state/siddur';
import { useSiddurNotes } from '../state/siddurNotes';
import { useStreak } from '../state/streak';
import { useTextStyle } from '../state/textStyle';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(async () => {}),
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));

const version = (lang: string) => fixture.versions.find((v) => v.language === lang)!.text;
const FIXTURE = { he: version('he'), en: version('en') };
const mockStore = {
  has: jest.fn(async () => true),
  get: jest.fn(async (ref: string) => ({ ref, ...FIXTURE })),
  stat: jest.fn(async () => ({ stored: 1, bytes: 1 })),
  pin: jest.fn(async () => {}),
  unpin: jest.fn(async () => {}),
  isRestNow: () => false,
};
jest.mock('../state/textStore', () => ({ getTextStore: () => mockStore }));

const JERUSALEM = {
  name: 'Jerusalem',
  latitude: 31.7781,
  longitude: 35.2354,
  timeZone: 'Asia/Jerusalem',
  israel: true,
};
const NOW = new Date('2026-10-20T06:00:00Z');
const initialStyle = useTextStyle.getState();
const initialProgress = useProgress.getState();
const initialStreak = useStreak.getState();

async function renderReader(service: ServiceId) {
  const view = await render(<SiddurReader service={service} now={NOW} initialNumToRender={1000} />);
  await waitFor(() => expect(screen.queryByText(/will appear once it is downloaded/)).toBeNull());
  return view;
}

describe('Siddur kavanah, compass and marking a service', () => {
  beforeEach(async () => {
    mockPush.mockClear();
    useTextStyle.setState(initialStyle, true);
    useProgress.setState(initialProgress, true);
    useStreak.setState(initialStreak, true);
    useSiddurNotes.setState({ collapsed: [] });
    useSettings.setState({ location: JERUSALEM, tradition: 'ashkenazi' });
    useSiddur.setState({ nusach: 'ashkenaz', status: 'complete', lastError: null });
    await setLanguage('en');
  });

  it('shows a collapsible kavanah note, and remembers it collapsed per section', async () => {
    const view = await renderReader('shacharit');
    expect(screen.getByTestId('kavanah-body-shema')).toHaveTextContent(/Shema Yisrael/);
    expect(screen.getByTestId('kavanah-body-shema')).toHaveTextContent(/Paraphrased from Berakhot 13b/);
    expect(screen.getByTestId('kavanah-body-pesukeiDezimra')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('kavanah-toggle-shema'));
    expect(screen.queryByTestId('kavanah-body-shema')).toBeNull();
    expect(screen.getByTestId('kavanah-body-pesukeiDezimra')).toBeTruthy();
    expect(useSiddurNotes.getState().collapsed).toEqual(['shema']);

    // Collapsed state survives leaving and reopening a service.
    await view.unmount();
    await renderReader('maariv');
    expect(screen.queryByTestId('kavanah-body-shema')).toBeNull();
    await fireEvent.press(screen.getByTestId('kavanah-toggle-shema'));
    expect(screen.getByTestId('kavanah-body-shema')).toBeTruthy();
  });

  it('shows notes in Hebrew when the app is in Hebrew', async () => {
    await setLanguage('he');
    await renderReader('shacharit');
    expect(screen.getByTestId('kavanah-body-shema')).toHaveTextContent(/שמע ישראל/);
  });

  it('links related lessons to the lesson screen', async () => {
    await renderReader('shacharit');
    const [lesson] = lessonsForSection(foundationsPath, 'shema');
    const body = screen.getByTestId('kavanah-body-shema');
    await fireEvent.press(within(body).getByTestId(`kavanah-lesson-${lesson.id}`));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/kavanah/[lessonId]', params: { lessonId: lesson.id } });
    expect(within(body).getByText(lesson.titleEn)).toBeTruthy();
    // A section with a note but no related lessons shows no links.
    expect(within(screen.getByTestId('kavanah-body-pesukeiDezimra')).queryByText('Related lessons')).toBeNull();
  });

  it('offers the compass only at the Amidah', async () => {
    const view = await renderReader('shacharit');
    const buttons = screen.getAllByTestId('face-jerusalem');
    expect(buttons).toHaveLength(1);
    expect(within(screen.getByTestId('kavanah-amidah')).getByTestId('face-jerusalem')).toHaveTextContent(
      'Face Jerusalem',
    );
    await fireEvent.press(buttons[0]);
    expect(mockPush).toHaveBeenCalledWith('/compass');

    await view.unmount();
    await renderReader('birkatHamazon');
    expect(screen.queryByTestId('face-jerusalem')).toBeNull();
    expect(screen.getByTestId('kavanah-body-birkatHamazon')).toBeTruthy();
  });

  it('awards prayerMarked XP once per service per day and counts the day for the streak', async () => {
    const today = civilDay(new Date(), JERUSALEM.timeZone);
    let view = await renderReader('shacharit');
    await fireEvent.press(screen.getByTestId('prayed-mark'));
    expect(screen.getByTestId('prayed-done')).toHaveTextContent(/Shacharit davened/);
    expect(screen.getByTestId('prayed-xp')).toHaveTextContent(`+${XP_RULES.prayerMarked} XP`);
    const afterFirst = useProgress.getState().progress;
    expect(afterFirst.counts.prayersMarked).toBe(1);
    expect(afterFirst.xp).toBe(XP_RULES.prayerMarked + XP_RULES.dayCompleted);
    expect(useStreak.getState().lastCountedDay).toBe(today);
    expect(useStreak.getState().current).toBe(1);

    // Reopening Shacharit the same day: already marked, nothing more to award.
    await view.unmount();
    view = await renderReader('shacharit');
    expect(screen.queryByTestId('prayed-mark')).toBeNull();
    expect(screen.getByTestId('prayed-done')).toBeTruthy();
    expect(useProgress.getState().recordAction({ type: 'prayerMarked', service: 'shacharit' }, today).gained).toBe(0);

    // Mincha is a separate service: its XP is awarded, but the day is only counted once.
    await view.unmount();
    await renderReader('mincha');
    await fireEvent.press(screen.getByTestId('prayed-mark'));
    const afterMincha = useProgress.getState().progress;
    expect(afterMincha.counts.prayersMarked).toBe(2);
    expect(afterMincha.xp).toBe(2 * XP_RULES.prayerMarked + XP_RULES.dayCompleted);
    expect(useStreak.getState().current).toBe(1);
  });

  it('has no "I davened" button outside Shacharit, Mincha and Maariv', async () => {
    await renderReader('birkatHamazon');
    expect(screen.queryByTestId('prayed-mark')).toBeNull();
  });
});
