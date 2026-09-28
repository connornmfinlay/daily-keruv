import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** An open book, for the Siddur tab. */
export function BookIcon({ color, size = 24 }: { color: ColorValue; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path d="M12 6.5v13" stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}
