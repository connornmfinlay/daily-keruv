import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';

type Props = { height?: number };

const palettes = {
  light: {
    skyTop: '#9CC8F2',
    skyBottom: '#FFF6E0',
    far: '#D9C9A6',
    mid: '#C7B084',
    near: '#E8DCC0',
    orb: '#F7C948',
  },
  dark: {
    skyTop: '#050B1F',
    skyBottom: '#1B2C5E',
    far: '#1F2B4D',
    mid: '#3A3124',
    near: '#5A4A33',
    orb: '#F3E7C4',
  },
} as const;

const STARS: [number, number, number][] = [
  [30, 20, 1.2], [80, 45, 0.8], [130, 15, 1], [190, 35, 1.4], [240, 12, 0.9],
  [300, 40, 1.1], [330, 22, 0.8], [60, 70, 0.9], [220, 65, 0.8], [160, 55, 1],
];

/** Decorative header: Judean hills under the sun by day, moon and stars by night. */
export function JerusalemBackdrop({ height = 160 }: Props) {
  const { scheme } = useTheme();
  const p = palettes[scheme];
  const isDark = scheme === 'dark';

  return (
    <View
      testID="jerusalem-backdrop"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ height, width: '100%' }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 360 160" preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={p.skyTop} />
            <Stop offset="1" stopColor={p.skyBottom} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="360" height="160" fill="url(#sky)" />
        {isDark ? (
          <>
            {STARS.map(([cx, cy, r]) => (
              <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="#FFFFFF" opacity={0.85} />
            ))}
            <Circle cx="280" cy="45" r="18" fill={p.orb} />
            <Circle cx="288" cy="40" r="16" fill={p.skyTop} />
          </>
        ) : (
          <>
            <Circle cx="280" cy="55" r="34" fill={p.orb} opacity={0.3} />
            <Circle cx="280" cy="55" r="22" fill={p.orb} />
          </>
        )}
        <Path d="M0 110 Q60 70 120 100 T240 90 T360 95 V160 H0 Z" fill={p.far} />
        <Path d="M0 125 Q80 95 170 120 T360 115 V160 H0 Z" fill={p.mid} />
        <Path d="M0 145 Q90 125 190 142 T360 138 V160 H0 Z" fill={p.near} />
      </Svg>
    </View>
  );
}
