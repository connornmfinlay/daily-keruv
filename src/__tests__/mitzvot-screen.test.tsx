import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import MitzvotScreen from '../../app/mitzvot';
import { MitzvahCard } from '../components/MitzvahCard';
import { setLanguage } from '../i18n';
import { allMitzvot, MITZVAH_CATEGORIES } from '../lib/mitzvot';
import { useSettings } from '../state/settings';

const initialSettings = useSettings.getState();

beforeEach(async () => {
  useSettings.setState({ ...initialSettings, tradition: 'ashkenazi' }, true);
  await setLanguage('en');
});

describe('Mitzvot screen', () => {
  it('renders groups and a today row', async () => {
    await render(<MitzvotScreen />);
    for (const c of MITZVAH_CATEGORIES) expect(screen.getByTestId(`mitzvot-group-${c}`)).toBeTruthy();
    expect(screen.getByTestId('mitzvot-today')).toBeTruthy();
  });

  it('filters by text and category, and opens a mitzvah', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await render(<MitzvotScreen />);
    await fireEvent.changeText(screen.getByTestId('mitzvot-search'), 'tefillin');
    expect(screen.queryByTestId('mitzvot-group-kashrut')).toBeNull();
    await fireEvent.press(screen.getByTestId('mitzvot-row-tefillin'));
    expect(push).toHaveBeenCalledWith({ pathname: '/mitzvah/[id]', params: { id: 'tefillin' } });
    await fireEvent.changeText(screen.getByTestId('mitzvot-search'), 'zzzqqq');
    expect(screen.getByTestId('mitzvot-empty')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('mitzvot-search'), '');
    await fireEvent.press(screen.getByTestId('mitzvot-chip-kashrut'));
    expect(screen.queryByTestId('mitzvot-group-prayer')).toBeNull();
    expect(screen.getByTestId('mitzvot-group-kashrut')).toBeTruthy();
    push.mockRestore();
  });

  it('shows Hebrew headings', async () => {
    await setLanguage('he');
    useSettings.setState({ language: 'he' });
    await render(<MitzvotScreen />);
    expect(screen.getAllByText('תפילה').length).toBeGreaterThan(1);
  });
});

describe('Home mitzvah card link', () => {
  it('navigates to the mitzvot list', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await render(<MitzvahCard mitzvah={allMitzvot()[0]} tradition="ashkenazi" lang="en" today="2026-09-30" />);
    await fireEvent.press(screen.getByTestId('mitzvah-see-all'));
    expect(push).toHaveBeenCalledWith('/mitzvot');
    push.mockRestore();
  });
});
