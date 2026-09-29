import type { HighlightColor } from '../lib/highlights';
import type { ResolvedScheme } from './resolve';

export const HIGHLIGHT_COLORS: readonly HighlightColor[] = ['gold', 'blue', 'green'];

/** Soft marker tints behind the text: pale by day, deep by night, so text stays readable. */
const TINTS: Record<ResolvedScheme, Record<HighlightColor, string>> = {
  light: { gold: '#FBE7A1', blue: '#D2DFFF', green: '#D4EED3' },
  dark: { gold: '#6A4F12', blue: '#26408A', green: '#23522A' },
};

/** Solid swatches for the colour dots and list markers. */
const SWATCHES: Record<ResolvedScheme, Record<HighlightColor, string>> = {
  light: { gold: '#D4A21A', blue: '#0038B8', green: '#2E7D32' },
  dark: { gold: '#E8B84A', blue: '#6F9BFF', green: '#6BC06F' },
};

export function highlightTint(color: HighlightColor, scheme: ResolvedScheme): string {
  return TINTS[scheme][color];
}

export function highlightSwatch(color: HighlightColor, scheme: ResolvedScheme): string {
  return SWATCHES[scheme][color];
}
