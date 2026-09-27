import { contrastRatio } from '../contrast';
import { darkTheme, lightTheme } from '../tokens';

describe('contrastRatio', () => {
  it('computes known ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21, 1);
  });

  it('is symmetric', () => {
    expect(contrastRatio('#0038B8', '#FFFFFF')).toBeCloseTo(contrastRatio('#FFFFFF', '#0038B8'), 5);
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
])('%s theme contrast (WCAG AA)', (_name, theme) => {
  it('text on background >= 4.5', () => {
    expect(contrastRatio(theme.colors.text, theme.colors.background)).toBeGreaterThanOrEqual(4.5);
  });

  it('primaryText on primary >= 4.5', () => {
    expect(contrastRatio(theme.colors.primaryText, theme.colors.primary)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('theme shape', () => {
  it('light and dark have identical keys', () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === 'object' ? keys(v).map((s) => `${k}.${s}`) : [k],
      );
    expect(keys(darkTheme).sort()).toEqual(keys(lightTheme).sort());
  });
});
