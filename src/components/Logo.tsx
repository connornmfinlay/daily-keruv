import { useId } from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

/** Cartoon Third Temple artwork. Mirrors scripts/make-icons.mjs (which writes assets/logo.svg). */
const C = {
  skyTop: '#A9D2F5',
  skyBottom: '#FFF6E0',
  sun: '#F9CF55',
  sunCore: '#FFE9A6',
  ray: '#F7C948',
  hillFar: '#D9C9A6',
  hillNear: '#C7B084',
  stone: '#F6EEDC',
  stoneShade: '#E6D6B4',
  gold: '#E3AC24',
  blue: '#0038B8',
  outline: '#7A5A2E',
} as const;

const RAYS = Array.from({ length: 12 }, (_, i) => {
  const r = (i * 30 * Math.PI) / 180;
  const at = (d: number) => [128 + d * Math.cos(r), 100 + d * Math.sin(r)] as const;
  const [x1, y1] = at(74);
  const [x2, y2] = at(90);
  return { key: i, x1, y1, x2, y2 };
});

const stroke = { stroke: C.outline, strokeWidth: 5, strokeLinejoin: 'round' } as const;

function Sun() {
  return (
    <>
      <Circle cx="128" cy="100" r="64" fill={C.sun} />
      <Circle cx="128" cy="100" r="48" fill={C.sunCore} opacity={0.6} />
    </>
  );
}

function Temple() {
  return (
    <>
      <Rect x="62" y="124" width="132" height="68" rx="10" fill={C.stone} {...stroke} />
      <Rect x="56" y="114" width="144" height="16" rx="8" fill={C.gold} {...stroke} />
      <Circle cx="108" cy="58" r="5" fill={C.gold} {...stroke} />
      <Circle cx="128" cy="56" r="5" fill={C.gold} {...stroke} />
      <Circle cx="148" cy="58" r="5" fill={C.gold} {...stroke} />
      <Rect x="96" y="72" width="64" height="120" rx="10" fill={C.stone} {...stroke} />
      <Rect x="90" y="62" width="76" height="16" rx="8" fill={C.gold} {...stroke} />
      <Path d="M120 116 V100 A8 8 0 0 1 136 100 V116 Z" fill={C.blue} {...stroke} />
      <Path d="M72 168 V152 A7 7 0 0 1 86 152 V168 Z" fill={C.blue} {...stroke} />
      <Path d="M170 168 V152 A7 7 0 0 1 184 152 V168 Z" fill={C.blue} {...stroke} />
      <Rect x="100" y="134" width="10" height="58" rx="4" fill={C.gold} {...stroke} />
      <Rect x="146" y="134" width="10" height="58" rx="4" fill={C.gold} {...stroke} />
      <Path d="M114 192 V158 A14 14 0 0 1 142 158 V192 Z" fill={C.blue} {...stroke} />
      <Rect x="50" y="188" width="156" height="14" rx="6" fill={C.stoneShade} {...stroke} />
      <Rect x="40" y="200" width="176" height="14" rx="7" fill={C.stoneShade} {...stroke} />
    </>
  );
}

type Props = {
  size?: number;
  /** `full`: sky tile with sun rays and hills. `mark`: Temple and sun on transparent. */
  variant?: 'full' | 'mark';
};

/** Daily Keruv brand mark: a friendly cartoon Third Temple under the Jerusalem sun. */
export function Logo({ size = 48, variant = 'mark' }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const skyId = `logo-sky-${uid}`;
  const clipId = `logo-tile-${uid}`;

  return (
    <Svg
      testID={`logo-${variant}`}
      width={size}
      height={size}
      viewBox="0 0 256 256"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {variant === 'full' ? (
        <>
          <Defs>
            <LinearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.skyTop} />
              <Stop offset="1" stopColor={C.skyBottom} />
            </LinearGradient>
            <ClipPath id={clipId}>
              <Rect width="256" height="256" rx="56" />
            </ClipPath>
          </Defs>
          <G clipPath={`url(#${clipId})`}>
            <Rect width="256" height="256" fill={`url(#${skyId})`} />
            {RAYS.map(({ key, ...r }) => (
              <Line key={key} {...r} stroke={C.ray} strokeWidth={8} strokeLinecap="round" opacity={0.75} />
            ))}
            <Sun />
            <Path
              d="M0 178 C40 156 84 164 116 174 C152 186 200 154 256 168 L256 256 L0 256 Z"
              fill={C.hillFar}
            />
            <Path
              d="M0 212 C56 194 116 204 156 210 C196 216 228 202 256 204 L256 256 L0 256 Z"
              fill={C.hillNear}
            />
            <Temple />
          </G>
        </>
      ) : (
        <>
          <Sun />
          <Ellipse cx="128" cy="216" rx="108" ry="22" fill={C.hillFar} />
          <Temple />
        </>
      )}
    </Svg>
  );
}
