import { View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';
import art from './backdropArt.json';

type Props = { height?: number };

type Shape = {
  el: 'rect' | 'circle' | 'ellipse' | 'path';
  fill: string;
  [attr: string]: string | number;
};
type GradientStop = { offset: number; color: string; opacity: number };
type Gradient = {
  id: string;
  type: 'linear' | 'radial';
  stops: GradientStop[];
  [attr: string]: string | number | GradientStop[];
};
type Scene = { defs: Gradient[]; shapes: Shape[] };

// The scene is drawn by scripts/make-backdrop.mjs (which also writes PNG previews).
const [WIDTH, HEIGHT] = art.viewBox;
const scenes = { light: art.light, dark: art.dark } as unknown as Record<'light' | 'dark', Scene>;

function GradientDef({ g }: { g: Gradient }) {
  const stops = g.stops.map((s, i) => (
    <Stop key={i} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
  ));
  if (g.type === 'linear') {
    return (
      <LinearGradient
        id={g.id}
        x1={g.x1 as number}
        y1={g.y1 as number}
        x2={g.x2 as number}
        y2={g.y2 as number}
      >
        {stops}
      </LinearGradient>
    );
  }
  return (
    <RadialGradient
      id={g.id}
      cx={g.cx as number}
      cy={g.cy as number}
      r={g.r as number}
      fx={g.fx as number}
      fy={g.fy as number}
      gradientUnits="userSpaceOnUse"
    >
      {stops}
    </RadialGradient>
  );
}

function ArtShape({ shape }: { shape: Shape }) {
  const { el, ...props } = shape;
  if (el === 'circle') return <Circle {...props} />;
  if (el === 'ellipse') return <Ellipse {...props} />;
  if (el === 'path') return <Path {...props} d={String(props.d)} />;
  return <Rect {...props} />;
}

/**
 * Decorative header: the Judean hills and an Old City skyline in honey-coloured stone under the
 * sun by day, or under the moon and stars by night. Illustrated, shows no specific holy site.
 */
export function JerusalemBackdrop({ height = 200 }: Props) {
  const { scheme } = useTheme();
  const scene = scenes[scheme];

  return (
    <View
      testID="jerusalem-backdrop"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ height, width: '100%' }}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax slice">
        <Defs>
          {scene.defs.map((g) => (
            <GradientDef key={g.id} g={g} />
          ))}
        </Defs>
        {scene.shapes.map((s, i) => (
          <ArtShape key={i} shape={s} />
        ))}
      </Svg>
    </View>
  );
}
