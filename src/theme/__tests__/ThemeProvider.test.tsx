import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import * as RN from 'react-native';

import { JerusalemBackdrop } from '../../components/JerusalemBackdrop';
import { useSettings } from '../../state/settings';
import { ThemeProvider, useTheme } from '../ThemeProvider';
import { darkTheme, lightTheme } from '../tokens';

function Probe() {
  const { scheme, theme } = useTheme();
  return <Text testID="probe">{`${scheme}:${theme.colors.background}`}</Text>;
}

describe('ThemeProvider', () => {
  // Reset before (not after) each test so no mounted provider sees the update.
  beforeEach(() => useSettings.getState().setThemePref('system'));
  afterEach(() => jest.restoreAllMocks());

  it('uses the stored preference', async () => {
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
    useSettings.getState().setThemePref('dark');
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent(`dark:${darkTheme.colors.background}`);
  });

  it('re-renders when the stored preference changes', async () => {
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent(`light:${lightTheme.colors.background}`);
    await act(() => useSettings.getState().setThemePref('dark'));
    expect(screen.getByTestId('probe')).toHaveTextContent(`dark:${darkTheme.colors.background}`);
  });

  it('follows the system scheme by default', async () => {
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent(`dark:${darkTheme.colors.background}`);
  });

  it('defaults to light outside a provider', async () => {
    await render(<Probe />);
    expect(screen.getByTestId('probe')).toHaveTextContent(`light:${lightTheme.colors.background}`);
  });

  it('renders the backdrop in both schemes', async () => {
    useSettings.getState().setThemePref('dark');
    await render(
      <ThemeProvider>
        <JerusalemBackdrop />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('jerusalem-backdrop', { includeHiddenElements: true })).toBeTruthy();
    await render(<JerusalemBackdrop />);
    expect(screen.getByTestId('jerusalem-backdrop', { includeHiddenElements: true })).toBeTruthy();
  });
});
