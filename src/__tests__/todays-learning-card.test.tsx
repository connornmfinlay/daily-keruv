import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { TodaysLearningCard } from '../components/TodaysLearningCard';
import { bookUnits, booksFor } from '../content/books';
import { setLanguage } from '../i18n';
import { allLessons, foundationsPath, nextLesson } from '../lib/kavanah';
import { useProgress } from '../state/progress';
import { useReading } from '../state/reading';
import { useSettings } from '../state/settings';

const initial = {
  settings: useSettings.getState(),
  reading: useReading.getState(),
  progress: useProgress.getState(),
};

beforeEach(async () => {
  useSettings.setState({ ...initial.settings, tradition: 'ashkenazi' }, true);
  useReading.setState(initial.reading, true);
  useProgress.setState(initial.progress, true);
  await setLanguage('en');
});

describe('TodaysLearningCard', () => {
  it('shows the current book unit and next lesson, and navigates', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    const book = booksFor('ashkenazi')[0];
    const unit = bookUnits(book)[0];
    const lesson = nextLesson(foundationsPath, [])!;
    await render(<TodaysLearningCard />);
    expect(screen.getByText(new RegExp(unit.labelEn))).toBeTruthy();
    expect(screen.getByText(new RegExp(lesson.titleEn))).toBeTruthy();

    await fireEvent.press(screen.getByTestId('learning-reading-row'));
    expect(push).toHaveBeenLastCalledWith({ pathname: '/learn/[bookId]', params: { bookId: book.id } });
    await fireEvent.press(screen.getByTestId('learning-kavanah-row'));
    expect(push).toHaveBeenLastCalledWith({ pathname: '/kavanah/[lessonId]', params: { lessonId: lesson.id } });
    push.mockRestore();
  });

  it('shows a gentle all-done line that opens the Kavanah tab', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    useProgress.setState({ completedLessons: allLessons().map((l) => l.id) });
    await render(<TodaysLearningCard />);
    expect(screen.queryByTestId('learning-kavanah-row')).toBeNull();
    expect(screen.getByText('All paths complete. Well done.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('learning-kavanah-done'));
    expect(push).toHaveBeenLastCalledWith('/kavanah');
    push.mockRestore();
  });
});
