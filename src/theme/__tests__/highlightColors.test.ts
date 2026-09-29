import { contrastRatio } from '../contrast';
import { HIGHLIGHT_COLORS, highlightTint } from '../highlightColors';
import { darkTheme, lightTheme } from '../tokens';

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('%s highlight tints', (scheme, theme) => {
  it.each(HIGHLIGHT_COLORS)('%s keeps text and muted text readable (WCAG AA)', (color) => {
    const tint = highlightTint(color, scheme);
    expect(contrastRatio(theme.colors.text, tint)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(theme.colors.textMuted, tint)).toBeGreaterThanOrEqual(3);
  });
});
