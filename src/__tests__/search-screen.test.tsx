import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import HomeScreen from '../../app/(tabs)/index';
import MitzvahScreen from '../../app/mitzvah/[id]';
import ParshaScreen from '../../app/parsha';
import SearchScreen from '../../app/search';
import { setLanguage } from '../i18n';
import { useSettings } from '../state/settings';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useLocalSearchParams: jest.fn(),
  Stack: { Screen: () => null },
}));

const params = useLocalSearchParams as jest.Mock;
const initialSettings = useSettings.getState();

beforeEach(async () => {
  useSettings.setState({ ...initialSettings, tradition: 'ashkenazi' }, true);
  params.mockReturnValue({});
  await setLanguage('en');
});

describe('Search screen', () => {
  it('shows a hint and the scope note before typing', async () => {
    await render(<SearchScreen />);
    expect(screen.getByTestId('search-hint')).toBeTruthy();
    expect(screen.getByTestId('search-note')).toHaveTextContent(/does not search the books or the siddur/i);
  });

  it('groups English results and opens the right screen', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await render(<SearchScreen />);
    await fireEvent.changeText(screen.getByTestId('search-input'), 'tefillin');
    expect(screen.getByTestId('search-group-mitzvah')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('search-result-mitzvah::tefillin'));
    expect(push).toHaveBeenCalledWith({ pathname: '/mitzvah/[id]', params: { id: 'tefillin' } });
    push.mockRestore();
  });

  it('opens a holiday and a parsha from their results', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await render(<SearchScreen />);
    await fireEvent.changeText(screen.getByTestId('search-input'), 'chanukah');
    const holiday = screen.getAllByTestId(/^search-result-holiday::/)[0];
    await fireEvent.press(holiday);
    expect(push).toHaveBeenLastCalledWith(
      expect.objectContaining({ pathname: '/topic/[section]/[id]', params: expect.objectContaining({ section: 'holidays' }) }),
    );
    await fireEvent.changeText(screen.getByTestId('search-input'), 'noach');
    await fireEvent.press(screen.getByTestId('search-result-parsha::Noach'));
    expect(push).toHaveBeenLastCalledWith({ pathname: '/parsha', params: { id: 'Noach' } });
    push.mockRestore();
  });

  it('finds Hebrew without nikud in a Hebrew UI, and says when nothing matches', async () => {
    await setLanguage('he');
    useSettings.setState({ language: 'he' });
    await render(<SearchScreen />);
    await fireEvent.changeText(screen.getByTestId('search-input'), 'תפילין');
    expect(screen.getByText('הנחת תפילין')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('search-input'), 'zzzzqqq');
    expect(screen.getByTestId('search-empty')).toBeTruthy();
  });

  it('respects the tradition setting', async () => {
    await render(<SearchScreen />);
    await fireEvent.changeText(screen.getByTestId('search-input'), 'kitniyot');
    expect(screen.queryByTestId('search-result-question:kashrut:kitniyot-ashkenazi')).toBeTruthy();
    expect(screen.queryByTestId('search-result-question:kashrut:kitniyot-sephardi')).toBeNull();
  });
});

describe('Search entry points', () => {
  it('has a search button on Home', async () => {
    await render(<HomeScreen />);
    expect(screen.getByTestId('home-search-button')).toBeTruthy();
  });

  it('shows a mitzvah from its id', async () => {
    params.mockReturnValue({ id: 'shema' });
    await render(<MitzvahScreen />);
    expect(screen.getByText('Saying the Shema')).toBeTruthy();
    params.mockReturnValue({ id: 'nope' });
    await render(<MitzvahScreen />);
    expect(screen.getByTestId('mitzvah-not-found')).toBeTruthy();
  });

  it('shows one named parsha without the weekly header', async () => {
    params.mockReturnValue({ id: 'Bo' });
    await render(<ParshaScreen />);
    expect(screen.getByTestId('parsha-Bo')).toBeTruthy();
    expect(screen.queryByTestId('parsha-week')).toBeNull();
  });
});
