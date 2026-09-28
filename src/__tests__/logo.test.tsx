import { render, screen } from '@testing-library/react-native';

import { BrandTitle } from '../components/BrandTitle';
import { Logo } from '../components/Logo';
import { setLanguage } from '../i18n';

const opts = { includeHiddenElements: true };

describe('Logo', () => {
  it.each(['full', 'mark'] as const)('renders the %s variant at the requested size', async (variant) => {
    await render(<Logo variant={variant} size={24} />);
    const svg = screen.getByTestId(`logo-${variant}`, opts);
    expect(svg.props.width).toBe(24);
    expect(svg.props.height).toBe(24);
  });

  it('defaults to the mark variant', async () => {
    await render(<Logo />);
    expect(screen.getByTestId('logo-mark', opts)).toBeTruthy();
  });

  it('draws the white tile only on the full variant', async () => {
    await render(<Logo variant="full" />);
    expect(screen.getByTestId('logo-tile', opts)).toBeTruthy();
    await render(<Logo variant="mark" />);
    expect(screen.queryByTestId('logo-tile', opts)).toBeNull();
  });
});

describe('BrandTitle', () => {
  // Switch language before (not after) each render so no mounted title sees the update.
  it('shows the logo mark next to the app name', async () => {
    await setLanguage('en');
    await render(<BrandTitle />);
    expect(screen.getByTestId('logo-mark', opts)).toBeTruthy();
    expect(screen.getByText('Daily Keruv')).toBeTruthy();
  });

  it('keeps the English app name in the Hebrew UI', async () => {
    await setLanguage('he');
    await render(<BrandTitle />);
    expect(screen.getByText('Daily Keruv')).toBeTruthy();
  });
});
