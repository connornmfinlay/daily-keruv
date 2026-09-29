import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import ParshaScreen from '../../app/parsha';
import { ParshaCard } from '../components/ParshaCard';
import { ParshaView } from '../components/ParshaView';
import { setLanguage } from '../i18n';
import { loadParsha } from '../lib/parsha';
import { useSettings } from '../state/settings';

const initialSettings = useSettings.getState();
const noach = loadParsha('Noach')!;

beforeEach(async () => {
  useSettings.setState(initialSettings, true);
  await setLanguage('en');
});

afterEach(() => jest.useRealTimers());

describe('Parsha screen', () => {
  it('shows the week, recap, themes, question and reading link', async () => {
    await render(<ParshaView date={new Date(2026, 9, 12, 12)} israel={false} lang="en" />);
    expect(screen.getByTestId('parsha-week')).toHaveTextContent('This week: 30 Tishrei 5787 – 6 Cheshvan 5787');
    expect(screen.getByText('Noach')).toBeTruthy();
    expect(screen.getByText(noach.recapEn)).toBeTruthy();
    for (const idea of noach.themes) expect(screen.getByText(`• ${idea.en}`)).toBeTruthy();
    expect(screen.getByText(noach.questionEn)).toBeTruthy();
    expect(screen.getByText('Where to read it: Genesis 6:9–11:32')).toBeTruthy();
  });

  it('opens the portion in the book reader', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await render(<ParshaView date={new Date(2026, 9, 12, 12)} israel={false} lang="en" />);
    await fireEvent.press(screen.getByTestId('parsha-read-Noach'));
    expect(push).toHaveBeenCalledWith({
      pathname: '/learn/[bookId]',
      params: { bookId: 'parsha', ref: noach.refs[0] },
    });
    push.mockRestore();
  });

  it('shows both recaps for a combined parsha', async () => {
    await render(<ParshaView date={new Date(2027, 6, 15, 12)} israel={false} lang="en" />);
    expect(screen.getByTestId('parsha-Chukat')).toBeTruthy();
    expect(screen.getByTestId('parsha-Balak')).toBeTruthy();
  });

  it('explains a holiday week', async () => {
    await render(<ParshaView date={new Date(2026, 8, 28, 12)} israel={false} lang="en" />);
    expect(screen.getByText(/holiday reading replaces the weekly parsha/)).toBeTruthy();
    expect(screen.queryByTestId('parsha-read-Noach')).toBeNull();
  });

  it('renders in Hebrew', async () => {
    await setLanguage('he');
    await render(<ParshaView date={new Date(2026, 9, 12, 12)} israel={false} lang="he" />);
    expect(screen.getByText(noach.titleHe)).toBeTruthy();
    expect(screen.getByText(noach.recapHe)).toBeTruthy();
    expect(screen.getByText(noach.questionHe)).toBeTruthy();
    expect(screen.getByText('היכן לקרוא: בראשית 6:9–11:32')).toBeTruthy();
  });

  it('route renders for today from settings', async () => {
    jest.useFakeTimers({ now: new Date('2026-10-12T09:00:00Z') });
    await render(<ParshaScreen />);
    expect(screen.getByTestId('parsha-Noach')).toBeTruthy();
  });

  it('home card links to the parsha screen', async () => {
    await render(<ParshaCard date={new Date(2026, 9, 12, 12)} israel={false} lang="en" />);
    expect(screen.getByTestId('parsha-card-link')).toBeTruthy();
    expect(screen.getByText('Read the recap ›')).toBeTruthy();
  });

  it('home card summarises an ordinary parsha', async () => {
    await render(<ParshaCard date={new Date(2026, 9, 12, 12)} israel={false} lang="en" />);
    expect(screen.getByText(noach.recapEn)).toBeTruthy();
  });

  it('home card summarises what a holiday reading is about', async () => {
    await render(<ParshaCard date={new Date(2026, 8, 26, 12)} israel={false} lang="en" />);
    expect(screen.getByText(/Torah's calendar of the appointed times/)).toBeTruthy();
  });

  it('home card summarises a holiday reading in Hebrew', async () => {
    await setLanguage('he');
    await render(<ParshaCard date={new Date(2026, 8, 26, 12)} israel={false} lang="he" />);
    expect(screen.getByText(/לוח המועדים של התורה/)).toBeTruthy();
  });

  it('holiday week screen explains the reading', async () => {
    // The Shabbat after 28 Sep 2026 is Shmini Atzeret (Diaspora): Deuteronomy 14:22-16:17.
    await render(<ParshaView date={new Date(2026, 8, 28, 12)} israel={false} lang="en" />);
    expect(screen.getByTestId('parsha-holiday-summary')).toHaveTextContent(/tithes.*pilgrimage festivals/);
  });
});
