import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import KavanahScreen from '../../app/(tabs)/kavanah';
import KavanahPathScreen from '../../app/kavanah/path/[pathId]';
import { LessonPlayer } from '../components/kavanah/LessonPlayer';
import { setLanguage } from '../i18n';
import { foundationsPath, pathLessons, PATHS } from '../lib/kavanah';
import { XP_RULES } from '../lib/progress';
import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success' },
}));

const mockParams: { pathId?: string } = {};
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ push: jest.fn() }),
  useLocalSearchParams: () => mockParams,
  Stack: { Screen: () => null },
}));

const initialProgress = useProgress.getState();
const lessons = pathLessons(foundationsPath);
const first = lessons[0];

/** Walk through every block, answering quizzes with the first option. */
async function playThrough() {
  for (let i = 0; i < first.blocks.length; i++) {
    const option = screen.queryByTestId('quiz-option-0');
    if (option) await fireEvent.press(option);
    await fireEvent.press(screen.getByTestId(i === first.blocks.length - 1 ? 'lesson-finish' : 'lesson-next'));
  }
}

describe('Kavanah', () => {
  beforeEach(async () => {
    useProgress.setState(initialProgress, true);
    await setLanguage('en');
    jest.clearAllMocks();
  });

  it('overview lists path cards with progress and opens the chosen path', async () => {
    useProgress.setState({ completedLessons: [first.id] });
    await render(<KavanahScreen />);
    expect(screen.getByText(foundationsPath.titleEn)).toBeTruthy();
    expect(screen.getByTestId(`kavanah-path-progress-${foundationsPath.id}`)).toHaveTextContent(
      `1 of ${lessons.length} lessons`,
    );
    expect(screen.getByText('Continue')).toBeTruthy();
    await fireEvent.press(screen.getByTestId(`kavanah-path-${foundationsPath.id}`));
    expect(useSettings.getState().kavanahPathId).toBe(foundationsPath.id);
  });

  it('overview shows Start for every untouched path', async () => {
    await render(<KavanahScreen />);
    expect(screen.getAllByText('Start')).toHaveLength(PATHS.length);
  });

  it('path screen shows the units and lesson states', async () => {
    useProgress.setState({ completedLessons: [first.id] });
    mockParams.pathId = foundationsPath.id;
    await render(<KavanahPathScreen />);
    for (const u of foundationsPath.units) {
      expect(screen.getByTestId(`kavanah-unit-${u.id}`)).toBeTruthy();
      expect(screen.getByText(u.titleEn)).toBeTruthy();
    }
    expect(screen.getByTestId(`lesson-node-${first.id}`).props.accessibilityLabel).toMatch(/Completed$/);
    expect(screen.getByTestId(`lesson-node-${lessons[1].id}`).props.accessibilityLabel).toMatch(/Up next$/);
    expect(screen.getByTestId(`lesson-node-${lessons[2].id}`).props.accessibilityLabel).toMatch(/Locked$/);
  });

  it('overview renders in Hebrew', async () => {
    await setLanguage('he');
    await render(<KavanahScreen />);
    expect(screen.getByText(foundationsPath.titleHe)).toBeTruthy();
  });

  it('plays a lesson to completion and awards XP once', async () => {
    await render(<LessonPlayer lessonId={first.id} />);
    expect(screen.getByText(first.titleEn)).toBeTruthy();
    await playThrough();
    expect(screen.getByTestId('lesson-complete')).toBeTruthy();
    expect(screen.getByTestId('lesson-xp')).toHaveTextContent(`+${XP_RULES.kavanahLesson} XP`);
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(useProgress.getState().completedLessons).toEqual([first.id]);
    expect(useProgress.getState().progress.xp).toBe(XP_RULES.kavanahLesson);

    // Replaying the lesson is welcome but earns nothing more.
    await screen.unmount();
    await render(<LessonPlayer lessonId={first.id} />);
    await playThrough();
    expect(screen.getByTestId('lesson-xp')).toHaveTextContent('+0 XP');
    expect(screen.getByTestId('lesson-review')).toBeTruthy();
    expect(useProgress.getState().progress.xp).toBe(XP_RULES.kavanahLesson);
  });

  it('gives instant quiz feedback and waits for an answer', async () => {
    const quizLesson = lessons.find((l) => l.blocks.some((b) => b.type === 'quiz'))!;
    const idx = quizLesson.blocks.findIndex((b) => b.type === 'quiz');
    const quiz = quizLesson.blocks[idx];
    if (quiz.type !== 'quiz') throw new Error('no quiz');
    await render(<LessonPlayer lessonId={quizLesson.id} />);
    for (let i = 0; i < idx; i++) await fireEvent.press(screen.getByTestId('lesson-next'));
    const nextId = idx === quizLesson.blocks.length - 1 ? 'lesson-finish' : 'lesson-next';
    expect(screen.getByTestId(nextId)).toBeDisabled();
    await fireEvent.press(screen.getByTestId(`quiz-option-${quiz.answer}`));
    expect(screen.getByTestId('quiz-feedback')).toHaveTextContent(/That's right!/);
    expect(screen.getByTestId(nextId)).toBeEnabled();
  });

  it('keeps reflection notes on-device in the store', async () => {
    const reflectLesson = lessons.find((l) => l.blocks.some((b) => b.type === 'reflect'))!;
    const idx = reflectLesson.blocks.findIndex((b) => b.type === 'reflect');
    await render(<LessonPlayer lessonId={reflectLesson.id} />);
    for (let i = 0; i < idx; i++) {
      const option = screen.queryByTestId('quiz-option-0');
      if (option) await fireEvent.press(option);
      await fireEvent.press(screen.getByTestId('lesson-next'));
    }
    await fireEvent.changeText(screen.getByTestId('reflect-note'), 'Slow down on the first line');
    expect(useProgress.getState().notes[`${reflectLesson.id}#${idx}`]).toBe('Slow down on the first line');
  });
});
