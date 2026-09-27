import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';

type Props = {
  /** Device heading in degrees (0 = north), or null while waiting for the sensor. */
  heading: number | null;
  /** Bearing to Jerusalem in degrees, or null without a location. */
  bearing: number | null;
  /** True when facing Jerusalem: the dial glows gold. */
  facing: boolean;
  /** Cardinal labels, localised: N, E, S, W. */
  cardinals: [string, string, string, string];
  size?: number;
};

// A small, friendly temple: rounded dome on a pillared base, centred on (0, 0).
const TEMPLE =
  'M-9 7h18v3h-18z M-7 -1h2v8h-2z M-1 -1h2v8h-2z M5 -1h2v8h-2z M-9 -3h18v2h-18z M-7 -3a7 7 0 0 1 14 0z';

/**
 * Compass dial. The card rotates so its N points at true north; a Temple marker sits at the
 * bearing to Jerusalem and a fixed pointer at the top shows where the phone is facing.
 */
export function CompassDial({ heading, bearing, facing, cardinals, size = 280 }: Props) {
  const { theme } = useTheme();
  const { colors } = theme;
  const c = size / 2;
  const r = c - 16;
  const rotation = -(heading ?? 0);

  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);
  const polar = (deg: number, radius: number) => {
    const rad = (deg * Math.PI) / 180;
    return { x: c + radius * Math.sin(rad), y: c - radius * Math.cos(rad) };
  };

  const marker = bearing === null ? null : polar(bearing, r - 30);

  return (
    <View
      testID="compass-dial"
      accessibilityRole="image"
      accessibilityState={{ selected: facing }}
      style={{ width: size, height: size, alignSelf: 'center' }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {facing ? (
          <G testID="compass-glow">
            <Circle cx={c} cy={c} r={r + 10} fill={colors.accent} opacity={0.15} />
            <Circle cx={c} cy={c} r={r + 5} fill={colors.accent} opacity={0.25} />
          </G>
        ) : null}
        <Circle
          cx={c}
          cy={c}
          r={r}
          fill={colors.surface}
          stroke={facing ? colors.accent : colors.border}
          strokeWidth={facing ? 4 : 2}
        />
        <G transform={`rotate(${rotation} ${c} ${c})`}>
          {ticks.map((deg) => {
            const major = deg % 90 === 0;
            const a = polar(deg, r - 2);
            const b = polar(deg, r - (major ? 16 : 8));
            return (
              <Line
                key={deg}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={major ? colors.text : colors.textMuted}
                strokeWidth={major ? 2 : 1}
              />
            );
          })}
          {cardinals.map((label, i) => {
            const p = polar(i * 90, r - 30);
            return (
              <SvgText
                key={label}
                x={p.x}
                y={p.y + 6}
                fontSize={16}
                fontWeight="700"
                textAnchor="middle"
                fill={i === 0 ? colors.primary : colors.text}
                transform={`rotate(${-rotation} ${p.x} ${p.y})`}
              >
                {label}
              </SvgText>
            );
          })}
          {marker && bearing !== null ? (
            <G testID="compass-marker">
              <Line
                x1={c}
                y1={c}
                x2={marker.x}
                y2={marker.y}
                stroke={colors.accent}
                strokeWidth={3}
                strokeLinecap="round"
              />
              <Circle cx={marker.x} cy={marker.y} r={16} fill={colors.surfaceAlt} stroke={colors.accent} strokeWidth={2} />
              <Path
                d={TEMPLE}
                fill={colors.accent}
                transform={`translate(${marker.x} ${marker.y}) rotate(${-rotation})`}
              />
            </G>
          ) : null}
        </G>
        {/* Fixed pointer: the direction the phone is facing. */}
        <Path
          d={`M${c} 2 L${c - 9} 20 L${c + 9} 20 Z`}
          fill={facing ? colors.accent : colors.primary}
        />
        <Circle cx={c} cy={c} r={5} fill={colors.primary} />
      </Svg>
    </View>
  );
}
