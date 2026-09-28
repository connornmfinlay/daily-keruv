import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';

import GuideTab from '../../app/(tabs)/guide';
import { FamilyGuide } from '../components/FamilyGuide';
import { KashrutGuide } from '../components/KashrutGuide';
import { ShabbatGuide } from '../components/ShabbatGuide';
import TopicScreen from '../../app/topic/[section]/[id]';
import { setLanguage } from '../i18n';
import { getFamilyFact, getKashrutFact, getShabbatFact } from '../lib/daily';
import { checklistItemIds } from '../lib/shabbatChecklist';
import { useSettings, type Location } from '../state/settings';
import { useShabbatChecklist } from '../state/shabbatChecklist';
import { useStreak } from '../state/streak';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useLocalSearchParams: jest.fn(),
  Stack: { Screen: () => null },
}));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success' },
}));

const params = useLocalSearchParams as jest.Mock;

const jerusalem: Location = {
  name: 'Jerusalem',
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
};

// Sunday 27 Sep 2026, 08:00 in Jerusalem. The coming Shabbat (3 Oct) is also Shemini Atzeret.
const NOW = new Date('2026-09-27T05:00:00Z');
const DAY = '2026-09-27';

const initialSettings = useSettings.getState();
const initialStreak = useStreak.getState();
const initialChecklist = useShabbatChecklist.getState();

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  useSettings.setState(
    {
      ...initialSettings,
      location: jerusalem,
      tradition: 'ashkenazi',
      candleLightingMinutes: 40,
      havdalahMinutes: 0,
    },
    true,
  );
  useStreak.setState({ ...initialStreak, shabbatotKept: 3 }, true);
  useShabbatChecklist.setState(initialChecklist, true);
  jest.mocked(Haptics.impactAsync).mockClear();
  jest.mocked(Haptics.notificationAsync).mockClear();
  await setLanguage('en');
});

afterEach(() => {
  jest.useRealTimers();
});

describe('ShabbatGuide', () => {
  it("shows the fact of the day, this week's times, the counter and topics", async () => {
    await render(<ShabbatGuide />);
    expect(screen.getByText(getShabbatFact(DAY, 'ashkenazi').en)).toBeTruthy();
    expect(screen.getByText('This Shabbat and Yom Tov')).toBeTruthy();
    expect(screen.getByTestId('shabbat-candles')).toHaveTextContent(/^Fri \d{1,2}:\d\d\sPM$/);
    expect(screen.getByTestId('shabbat-havdalah')).toHaveTextContent(/^Sat \d{1,2}:\d\d\sPM$/);
    expect(screen.getByTestId('shabbat-kept')).toHaveTextContent('3');
    expect(screen.getByText('Shabbatot and Yom Tov kept')).toBeTruthy();
    expect(screen.getByTestId('topic-candle-lighting')).toHaveTextContent('Candle lighting');
    expect(screen.getByTestId('topic-melachot')).toHaveTextContent('The 39 melachot');
  });

  it('asks for a location when none is set, but still shows the counter', async () => {
    useSettings.setState({ location: null });
    await render(<ShabbatGuide />);
    expect(screen.getByTestId('shabbat-open-settings')).toBeTruthy();
    expect(screen.queryByTestId('shabbat-candles')).toBeNull();
    expect(screen.getByTestId('shabbat-kept')).toHaveTextContent('3');
  });

  it('shows topics in Hebrew', async () => {
    await setLanguage('he');
    await render(<ShabbatGuide />);
    expect(screen.getByTestId('topic-candle-lighting')).toHaveTextContent('הדלקת נרות');
    expect(screen.getByText('השבת והחג הקרובים')).toBeTruthy();
    expect(screen.getByText(getShabbatFact(DAY, 'ashkenazi').he)).toBeTruthy();
  });
});

describe('Shabbat checklist', () => {
  it('shows the checklist with nothing ticked', async () => {
    await render(<ShabbatGuide />);
    expect(screen.getByText('Getting ready for Shabbat and Yom Tov')).toBeTruthy();
    expect(screen.getByTestId('shabbat-checklist-progress')).toHaveTextContent(/^0 of \d+ ready$/);
    expect(screen.getByTestId('checklist-candles')).toHaveTextContent(/Shabbat candles/);
    expect(screen.getByTestId('checklist-candles').props.accessibilityState.checked).toBe(false);
  });

  it('ticks and unticks items and updates the count', async () => {
    await render(<ShabbatGuide />);
    await fireEvent.press(screen.getByTestId('checklist-wine'));
    expect(screen.getByTestId('checklist-wine').props.accessibilityState.checked).toBe(true);
    expect(screen.getByTestId('shabbat-checklist-progress')).toHaveTextContent(/^1 of \d+ ready$/);
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByTestId('checklist-wine'));
    expect(screen.getByTestId('shabbat-checklist-progress')).toHaveTextContent(/^0 of \d+ ready$/);
  });

  it('celebrates once everything is ticked', async () => {
    await render(<ShabbatGuide />);
    for (const id of checklistItemIds()) await fireEvent.press(screen.getByTestId(`checklist-${id}`));
    expect(screen.getByTestId('shabbat-checklist-progress')).toHaveTextContent('All ready. Shabbat shalom!');
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  });

  it('ignores ticks left over from a previous Shabbat', async () => {
    useShabbatChecklist.setState({ weekKey: '2026-09-25-shabbat', done: { wine: true } });
    await render(<ShabbatGuide />);
    expect(screen.getByTestId('shabbat-checklist-progress')).toHaveTextContent(/^0 of/);
  });

  it('works without a location', async () => {
    useSettings.setState({ location: null });
    await render(<ShabbatGuide />);
    expect(screen.getByText('Getting ready for Shabbat')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('checklist-challah'));
    expect(screen.getByTestId('shabbat-checklist-progress')).toHaveTextContent(/^1 of/);
  });

  it('is shown in Hebrew', async () => {
    await setLanguage('he');
    await render(<ShabbatGuide />);
    expect(screen.getByText('מתכוננים לשבת וליום טוב')).toBeTruthy();
    expect(screen.getByTestId('checklist-wine')).toHaveTextContent('יין או מיץ ענבים לקידוש');
  });
});

describe('KashrutGuide', () => {
  it('shows the fact of the day and the topic list', async () => {
    useSettings.setState({ tradition: 'sephardi' });
    await render(<KashrutGuide />);
    expect(screen.getByText(getKashrutFact(DAY, 'sephardi').en)).toBeTruthy();
    expect(screen.getByTestId('topic-meat-and-dairy')).toHaveTextContent('Meat and dairy');
    expect(screen.getByTestId('topic-pesach-kitniyot')).toHaveTextContent('Pesach and kitniyot');
  });
});

describe('Kashrut questions', () => {
  it('sits between the fact and the topic list, with answers hidden', async () => {
    await render(<KashrutGuide />);
    const order = screen
      .getAllByTestId(/^(kashrut-fact-card|kashrut-questions-card|kashrut-topics)$/)
      .map((n) => n.props.testID);
    expect(order).toEqual(['kashrut-fact-card', 'kashrut-questions-card', 'kashrut-topics']);
    expect(screen.getByTestId('question-start-small')).toBeTruthy();
    expect(screen.queryByTestId('answer-start-small')).toBeNull();
  });

  it('opens one answer at a time and closes it again', async () => {
    await render(<KashrutGuide />);
    await fireEvent.press(screen.getByTestId('question-wine'));
    expect(screen.getByTestId('answer-wine')).toHaveTextContent(/kosher certification/);
    expect(screen.getByTestId('question-more-wine')).toHaveTextContent('Read more: Milk, cheese, bread and wine');
    await fireEvent.press(screen.getByTestId('question-eggs'));
    expect(screen.queryByTestId('answer-wine')).toBeNull();
    expect(screen.getByTestId('answer-eggs')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('question-eggs'));
    expect(screen.queryByTestId('answer-eggs')).toBeNull();
  });

  it('shows the Ashkenazi answers for an Ashkenazi user', async () => {
    await render(<KashrutGuide />);
    expect(screen.getByTestId('question-wait-ashkenazi')).toBeTruthy();
    expect(screen.queryByTestId('question-wait-sephardi')).toBeNull();
  });

  it('shows the Sephardi answers for a Sephardi user', async () => {
    useSettings.setState({ tradition: 'sephardi' });
    await render(<KashrutGuide />);
    expect(screen.getByTestId('question-wait-sephardi')).toBeTruthy();
    expect(screen.queryByTestId('question-wait-ashkenazi')).toBeNull();
  });

  it('is shown in Hebrew', async () => {
    await setLanguage('he');
    await render(<KashrutGuide />);
    expect(screen.getByText('שאלות נפוצות')).toBeTruthy();
    expect(screen.getByTestId('question-wine')).toHaveTextContent(/^האם יין או מיץ ענבים צריכים להיות כשרים\?/);
  });
});

describe('TopicScreen', () => {
  it('shows only the Ashkenazi items for an Ashkenazi user', async () => {
    params.mockReturnValue({ section: 'kashrut', id: 'pesach-kitniyot' });
    await render(<TopicScreen />);
    expect(screen.getByText('Pesach and kitniyot')).toBeTruthy();
    expect(screen.getAllByText('Ashkenazi custom').length).toBeGreaterThan(0);
    expect(screen.queryByText('Sephardi custom')).toBeNull();
    expect(screen.getByText('Source: Rema, Orach Chaim 453:1')).toBeTruthy();
  });

  it('shows only the Sephardi items for a Sephardi user', async () => {
    useSettings.setState({ tradition: 'sephardi' });
    params.mockReturnValue({ section: 'kashrut', id: 'pesach-kitniyot' });
    await render(<TopicScreen />);
    expect(screen.getAllByText('Sephardi custom').length).toBeGreaterThan(0);
    expect(screen.queryByText('Ashkenazi custom')).toBeNull();
  });

  it('says so when the topic does not exist', async () => {
    params.mockReturnValue({ section: 'siddur', id: 'nope' });
    await render(<TopicScreen />);
    expect(screen.getByText('This topic could not be found.')).toBeTruthy();
  });
});

describe('GuideTab', () => {
  it('shows Shabbat first and switches to Kashrut', async () => {
    await render(<GuideTab />);
    expect(screen.getByTestId('shabbat-fact-card')).toBeTruthy();
    expect(screen.queryByTestId('kashrut-fact-card')).toBeNull();
    await fireEvent.press(screen.getByTestId('guide-switch-kashrut'));
    expect(screen.getByTestId('kashrut-fact-card')).toBeTruthy();
    expect(screen.queryByTestId('shabbat-fact-card')).toBeNull();
  });
});

describe('FamilyGuide', () => {
  it('shows a fact of the day, a welcome and the topic list', async () => {
    await render(<FamilyGuide />);
    expect(screen.getByTestId('family-intro')).toBeTruthy();
    expect(screen.getByTestId('family-fact-card')).toBeTruthy();
    expect(screen.getByText(getFamilyFact(DAY, 'ashkenazi').en)).toBeTruthy();
    expect(screen.getByTestId('topic-mezuzah')).toHaveTextContent('The mezuzah');
    expect(screen.getByTestId('topic-family-purity')).toBeTruthy();
  });

  it('is shown in Hebrew', async () => {
    await setLanguage('he');
    await render(<FamilyGuide />);
    expect(screen.getByTestId('topic-mezuzah')).toHaveTextContent('המזוזה');
  });

  it('is the fourth segment of the Guide tab', async () => {
    await render(<GuideTab />);
    await fireEvent.press(screen.getByTestId('guide-switch-family'));
    expect(screen.getByTestId('family-intro')).toBeTruthy();
    expect(screen.queryByTestId('shabbat-fact-card')).toBeNull();
  });

  it('opens a family topic with its sources and the tradition tag', async () => {
    params.mockReturnValue({ section: 'family', id: 'blessing-children' });
    await render(<TopicScreen />);
    expect(screen.getByText('Blessing children on Friday night')).toBeTruthy();
    expect(screen.getByText('Source: Numbers 6:24-26')).toBeTruthy();
    expect(screen.getAllByText('Ashkenazi custom').length).toBeGreaterThan(0);
    expect(screen.queryByText('Sephardi custom')).toBeNull();
  });

  it('opens the family purity overview with the kind framing first', async () => {
    params.mockReturnValue({ section: 'family', id: 'family-purity' });
    await render(<TopicScreen />);
    expect(screen.getByTestId('guide-item-0')).toHaveTextContent(/private and personal/);
  });
});
