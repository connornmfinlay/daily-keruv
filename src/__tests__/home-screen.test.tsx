import { render, screen } from '@testing-library/react-native';

import HomeScreen from '../../app/(tabs)/index';

describe('HomeScreen', () => {
  it('renders the title', async () => {
    await render(<HomeScreen />);
    expect(screen.getByText('Home')).toBeTruthy();
  });

  it('shows the Jerusalem backdrop', async () => {
    await render(<HomeScreen />);
    expect(screen.getByTestId('jerusalem-backdrop', { includeHiddenElements: true })).toBeTruthy();
  });
});
