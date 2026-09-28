import type { ReactNode } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

type IconProps = { color: ColorValue; size?: number };

function Icon({ color, size = 24, children }: IconProps & { children: (props: object) => ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {children({ stroke: color, strokeWidth: 1.8, strokeLinejoin: 'round', strokeLinecap: 'round' })}
    </Svg>
  );
}

/** A little house, for the Home tab. */
export function HomeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      {(p) => (
        <>
          <Path d="M3 11.5 12 4l9 7.5" {...p} />
          <Path d="M5.5 10v9.5h13V10" {...p} />
          <Path d="M10 19.5V14h4v5.5" {...p} />
        </>
      )}
    </Icon>
  );
}

/** A scroll, for the Learn tab. */
export function LearnIcon(props: IconProps) {
  return (
    <Icon {...props}>
      {(p) => (
        <>
          <Path d="M4 4v16M20 4v16" {...p} />
          <Path d="M4 7h16M4 17h16" {...p} />
          <Path d="M9 11h6M9 13.5h4" {...p} />
        </>
      )}
    </Icon>
  );
}

/** A flame, for the Kavanah (intention) tab. */
export function KavanahIcon(props: IconProps) {
  return (
    <Icon {...props}>
      {(p) => (
        <Path
          d="M12 3c.8 3.4 5.5 5.6 5.5 10a5.5 5.5 0 0 1-11 0c0-2.2 1-3.6 2.2-4.8.3 1.6 1 2.4 1.8 2.8C10.3 8.6 11 6 12 3Z"
          {...p}
        />
      )}
    </Icon>
  );
}

/** A Star of David, for the Guide (Shabbat and Kashrut) tab. */
export function GuideIcon(props: IconProps) {
  return (
    <Icon {...props}>
      {(p) => (
        <>
          <Path d="M12 3l7.8 13.5H4.2Z" {...p} />
          <Path d="M4.2 7.5h15.6L12 21Z" {...p} />
        </>
      )}
    </Icon>
  );
}
