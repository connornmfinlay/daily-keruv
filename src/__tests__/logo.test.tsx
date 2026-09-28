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

  it('gives each full logo its own gradient ids', async () => {
    await render(
      <>
        <Logo variant="full" />
        <Logo variant="full" />
      </>,
    );
    const ids = JSON.stringify(screen.toJSON()).match(/"name":"logo-sky-[^"]*"/g) ?? [];
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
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
