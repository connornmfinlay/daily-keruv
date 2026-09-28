import Svg, { Circle, Path, Rect } from 'react-native-svg';

import art from './logoArt.json';

/** Cartoon Third Temple artwork, shared with scripts/make-icons.mjs (which writes the app icons). */
type Shape = {
  el: 'rect' | 'circle' | 'path';
  fill: string;
  line?: number;
  stroke?: string;
  strokeWidth?: number;
  decor?: boolean;
  fullOnly?: boolean;
  [attr: string]: string | number | boolean | undefined;
};

const palette = art.palette as Record<string, string>;
const shapes = art.shapes as Shape[];
const GEOMETRY = ['cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'rx', 'd', 'opacity'] as const;

function ArtShape({ shape }: { shape: Shape }) {
  const props: Record<string, string | number> = {};
  for (const k of GEOMETRY) {
    const v = shape[k];
    if (typeof v === 'string' || typeof v === 'number') props[k] = v;
  }
  props.fill = shape.fill === 'none' ? 'none' : palette[shape.fill];
  if (shape.line) {
    props.stroke = palette.outline;
    props.strokeWidth = shape.line;
  }
  if (shape.stroke) {
    props.stroke = palette[shape.stroke];
    props.strokeWidth = shape.strokeWidth ?? 2;
  }
  const common = { ...props, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
  if (shape.el === 'circle') return <Circle {...common} />;
  if (shape.el === 'path') return <Path {...common} d={String(props.d)} />;
  return <Rect {...common} />;
}

type Props = {
  size?: number;
  /** `full`: white tile with the sun glow. `mark`: the Temple and sun on transparent. */
  variant?: 'full' | 'mark';
};

/** Daily Keruv brand mark: a friendly cartoon Third Temple under the Jerusalem sun. */
export function Logo({ size = 48, variant = 'mark' }: Props) {
  const full = variant === 'full';
  return (
    <Svg
      testID={`logo-${variant}`}
      width={size}
      height={size}
      viewBox="0 0 256 256"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {full && <Rect testID="logo-tile" width="256" height="256" rx="56" fill={palette.white} />}
      {shapes
        .filter((s) => full || !s.fullOnly)
        .map((s, i) => (
          <ArtShape key={i} shape={s} />
        ))}
    </Svg>
  );
}
