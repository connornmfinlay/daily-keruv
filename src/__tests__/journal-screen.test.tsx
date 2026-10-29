import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';

import JournalScreen from '../../app/journal';
import SettingsScreen from '../../app/settings';
import { JournalPrompt } from '../components/JournalPrompt';
import { LessonPlayer } from '../components/kavanah/LessonPlayer';
import { MitzvahCard } from '../components/MitzvahCard';
import { setLanguage } from '../i18n';
import mitzvot from '../content/mitzvot.json';
import type { Mitzvah } from '../lib/daily';
import { foundationsPath, pathLessons } from '../lib/kavanah';
import { monthAgo, yearAgo } from '../lib/journal';
import { civilDay } from '../lib/time';
import { useJournal } from '../state/journal';
import { useProgress } from '../state/progress';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success' },
}));

void [Pressable, ScrollView, Text, TextInput, View];

const initialJournal = useJournal.getState();
const initialProgress = useProgress.getState();
const today = civilDay(new Date());
const mitzvah = (mitzvot as Mitzvah[])[0];
const first = pathLessons(foundationsPath)[0];

beforeEach(async () => {
  useJournal.setState(initialJournal, true);
  useProgress.setState(initialProgress, true);
  await setLanguage('en');
});

describe('JournalPrompt', () => {
  it('saves a line to the private journal', async () => {
    await render(<JournalPrompt kind="mitzvah" refId="m1" day="2026-09-28" />);
    expect(screen.getByTestId('journal-save')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('journal-input'), 'שלום, a good day');
    await fireEvent.press(screen.getByTestId('journal-save'));
    expect(screen.getByTestId('journal-saved')).toBeTruthy();
    expect(useJournal.getState().entries).toMatchObject([
      { date: '2026-09-28', kind: 'mitzvah', refId: 'm1', text: 'שלום, a good day' },
    ]);
  });

  it('skipping saves nothing and costs no XP', async () => {
    const xp = useProgress.getState().progress.xp;
    await render(<JournalPrompt kind="kavanah" refId="l1" day="2026-09-28" />);
    await fireEvent.press(screen.getByTestId('journal-skip'));
    expect(screen.queryByTestId('journal-prompt')).toBeNull();
    expect(useJournal.getState().entries).toEqual([]);
    expect(useProgress.getState().progress.xp).toBe(xp);
  });

  it('is offered in Hebrew too', async () => {
    await setLanguage('he');
    await render(<JournalPrompt kind="mitzvah" refId="m1" day="2026-09-28" />);
    expect(screen.getByTestId('journal-skip')).toHaveTextContent('דילוג');
  });
});

describe('prompt placement', () => {
  it('appears on the mitzvah card only after "I read it"', async () => {
    await render(<MitzvahCard mitzvah={mitzvah} tradition="ashkenazi" lang="en" today={today} />);
    expect(screen.queryByTestId('journal-prompt')).toBeNull();
    await fireEvent.press(screen.getByTestId('mitzvah-read'));
    expect(screen.getByTestId('journal-prompt')).toBeTruthy();
    expect(screen.getByTestId('mitzvah-read-done')).toBeTruthy();
  });

  it('appears when a Kavanah lesson is completed', async () => {
    await render(<LessonPlayer lessonId={first.id} />);
    for (let i = 0; i < first.blocks.length; i++) {
      const option = screen.queryByTestId('quiz-option-0');
      if (option) await fireEvent.press(option);
      await fireEvent.press(screen.getByTestId(i === first.blocks.length - 1 ? 'lesson-finish' : 'lesson-next'));
    }
    expect(screen.getByTestId('lesson-complete')).toBeTruthy();
    expect(screen.getByTestId('journal-prompt')).toBeTruthy();
  });
});

describe('JournalScreen', () => {
  it('shows a gentle empty state', async () => {
    await render(<JournalScreen />);
    expect(screen.getByTestId('journal-empty')).toBeTruthy();
    expect(screen.queryByTestId('journal-export')).toBeNull();
  });

  it('lists entries by date, edits and deletes them', async () => {
    const { add } = useJournal.getState();
    const a = add({ date: '2026-09-01', kind: 'mitzvah', refId: 'm1', text: 'older' }) as string;
    const b = add({ date: '2026-09-03', kind: 'kavanah', refId: 'l1', text: 'newer' }) as string;
    await render(<JournalScreen />);
    const headers = screen.getAllByRole('header').map((h) => h.props.children);
    expect(headers).toEqual(['3 September 2026', '1 September 2026']);

    await fireEvent.press(screen.getByTestId(`journal-edit-${a}`));
    await fireEvent.changeText(screen.getByTestId(`journal-edit-input-${a}`), 'edited');
    await fireEvent.press(screen.getByTestId(`journal-save-${a}`));
    expect(screen.getByText('edited')).toBeTruthy();

    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      buttons?.find((x) => x.style === 'destructive')?.onPress?.();
    });
    await fireEvent.press(screen.getByTestId(`journal-delete-${b}`));
    expect(useJournal.getState().entries.map((e) => e.id)).toEqual([a]);
    alert.mockRestore();
  });

  it('resurfaces entries from this day last month and last year', async () => {
    const { add } = useJournal.getState();
    add({ date: monthAgo(today), kind: 'mitzvah', refId: 'm1', text: 'a month back' });
    add({ date: yearAgo(today), kind: 'mitzvah', refId: 'm1', text: 'a year back' });
    await render(<JournalScreen />);
    expect(screen.getByTestId('journal-month-ago')).toHaveTextContent(/a month back/);
    expect(screen.getByTestId('journal-year-ago')).toHaveTextContent(/a year back/);
  });

  it('shows the mitzvah or lesson title in the current language and opens it', async () => {
    const { add } = useJournal.getState();
    const a = add({ date: '2026-09-01', kind: 'mitzvah', refId: 'shema', text: 'x' }) as string;
    const b = add({ date: '2026-09-02', kind: 'kavanah', refId: first.id, text: 'y' }) as string;
    const c = add({ date: '2026-09-03', kind: 'mitzvah', refId: 'gone', text: 'z' }) as string;
    add({ date: monthAgo(today), kind: 'mitzvah', refId: 'shema', text: 'back' });
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await render(<JournalScreen />);
    expect(screen.getByTestId(`journal-title-${a}`)).toHaveTextContent('Mitzvah: Saying the Shema');
    expect(screen.getByTestId(`journal-title-${b}`)).toHaveTextContent(`Kavanah lesson: ${first.titleEn}`);
    expect(screen.queryByTestId(`journal-title-${c}`)).toBeNull();
    expect(screen.getByTestId('journal-month-ago')).toHaveTextContent(/Saying the Shema/);

    await fireEvent.press(screen.getByTestId(`journal-title-${a}`));
    expect(push).toHaveBeenCalledWith({ pathname: '/mitzvah/[id]', params: { id: 'shema' } });
    await fireEvent.press(screen.getByTestId(`journal-title-${b}`));
    expect(push).toHaveBeenCalledWith({ pathname: '/kavanah/[lessonId]', params: { lessonId: first.id } });
    push.mockRestore();
  });

  it('shows titles in Hebrew after switching language', async () => {
    const a = useJournal.getState().add({ date: '2026-09-01', kind: 'mitzvah', refId: 'shema', text: 'x' }) as string;
    await setLanguage('he');
    await render(<JournalScreen />);
    expect(screen.getByTestId(`journal-title-${a}`)).toHaveTextContent('מצווה: קריאת שמע');
  });

  it('exports plain text through the share sheet, only when asked', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    useJournal.getState().add({ date: '2026-09-01', kind: 'mitzvah', refId: 'm1', text: 'for me' });
    await render(<JournalScreen />);
    expect(share).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('journal-export'));
    expect(share).toHaveBeenCalledWith({ message: expect.stringContaining('for me') });
    share.mockRestore();
  });
});

describe('Settings journal wipe', () => {
  it('links to the journal and wipes all entries after confirming', async () => {
    useJournal.getState().add({ date: '2026-09-01', kind: 'mitzvah', refId: 'm1', text: 'x' });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      buttons?.find((b) => b.style === 'destructive')?.onPress?.();
    });
    await render(<SettingsScreen />);
    expect(screen.getByTestId('open-journal')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('journal-wipe'));
    expect(useJournal.getState().entries).toEqual([]);
    alert.mockRestore();
  });
});
