import { Link } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path as SvgPath, Rect } from 'react-native-svg';

import { nextLesson, type Lesson, type Path } from '../../lib/kavanah';
import { useTheme } from '../../theme/ThemeProvider';

export type LessonStatus = 'completed' | 'current' | 'locked';

/** Done lessons are completed, the first open one is current, the rest are locked. */
export function lessonStatus(path: Path, lessonId: string, completed: readonly string[]): LessonStatus {
  if (completed.includes(lessonId)) return 'completed';
  return nextLesson(path, completed)?.id === lessonId ? 'current' : 'locked';
}

const NODE = 56;
const HEADER_H = 56;
const ROW_H = 118;
const GOAL_H = 120;
const LABEL_W = 150;
/** Zigzag of the road across the width, like a path winding up the Judean hills. */
const ZIGZAG = [0.5, 0.74, 0.5, 0.26];

type Point = { x: number; y: number };
type NodeLayout = Point & { lesson: Lesson; number: number };
type HeaderLayout = { y: number; title: string; n: number; id: string };

type Props = { path: Path; completed: readonly string[]; lang: 'en' | 'he' };

/**
 * Units and lessons as a winding "road up to Jerusalem". The map is forced to LTR layout
 * (RN would otherwise swap `left`/`right` in RTL) so node positions line up with the SVG
 * road; the text inside still reads right-to-left in Hebrew.
 */
export function PathMap({ path, completed, lang }: Props) {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const [width, setWidth] = useState(340);
  const he = lang === 'he';

  const headers: HeaderLayout[] = [];
  const nodes: NodeLayout[] = [];
  let y = 0;
  let i = 0;
  path.units.forEach((u, ui) => {
    headers.push({ y, title: he ? u.titleHe : u.titleEn, n: ui + 1, id: u.id });
    y += HEADER_H;
    for (const lesson of u.lessons) {
      nodes.push({ lesson, number: i + 1, x: ZIGZAG[i % ZIGZAG.length] * width, y: y + NODE / 2 + 8 });
      y += ROW_H;
      i += 1;
    }
  });
  const goal: Point = { x: width / 2, y: y + 40 };
  const height = y + GOAL_H;

  const points: Point[] = [...nodes, goal];
  const road = (pts: Point[]) =>
    pts
      .map((p, k) => {
        if (k === 0) return `M ${p.x} ${p.y}`;
        const prev = pts[k - 1];
        const my = (prev.y + p.y) / 2;
        return `C ${prev.x} ${my} ${p.x} ${my} ${p.x} ${p.y}`;
      })
      .join(' ');
  const doneCount = nodes.findIndex((n) => !completed.includes(n.lesson.id));
  const walked = doneCount === -1 ? points : points.slice(0, doneCount + 1);

  return (
    <View
      testID="kavanah-path-map"
      style={{ height, marginHorizontal: theme.spacing.md, direction: 'ltr' }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        <SvgPath d={road(points)} stroke={colors.surfaceAlt} strokeWidth={22} fill="none" strokeLinecap="round" />
        <SvgPath d={road(points)} stroke={colors.border} strokeWidth={2} strokeDasharray="6 10" fill="none" />
        {walked.length > 1 && (
          <SvgPath d={road(walked)} stroke={colors.accent} strokeWidth={6} fill="none" strokeLinecap="round" />
        )}
        {/* Jerusalem on the hill: golden sun behind a small walled city. */}
        <Circle cx={goal.x} cy={goal.y - 6} r={30} fill={colors.accent} opacity={0.25} />
        <Rect x={goal.x - 34} y={goal.y + 4} width={68} height={22} rx={3} fill={colors.surfaceAlt} />
        <SvgPath
          d={`M ${goal.x - 16} ${goal.y + 4} A 16 16 0 0 1 ${goal.x + 16} ${goal.y + 4} Z`}
          fill={colors.accent}
        />
      </Svg>

      {headers.map((h) => (
        <View
          key={h.id}
          testID={`kavanah-unit-${h.id}`}
          style={{ position: 'absolute', top: h.y + 8, left: 0, right: 0, alignItems: 'center' }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: theme.radius.pill,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.xs,
            }}
          >
            <Text accessibilityRole="header" style={{ color: colors.textMuted, fontSize: theme.font.sm, textAlign: 'center' }}>
              {t('kavanah.unit', { n: h.n })}
            </Text>
            <Text style={{ color: colors.text, fontSize: theme.font.md, fontWeight: '700', textAlign: 'center' }}>
              {h.title}
            </Text>
          </View>
        </View>
      ))}

      {nodes.map((n) => {
        const status = lessonStatus(path, n.lesson.id, completed);
        const title = he ? n.lesson.titleHe : n.lesson.titleEn;
        const bg = status === 'completed' ? colors.accent : status === 'current' ? colors.primary : colors.surfaceAlt;
        const fg = status === 'locked' ? colors.textMuted : colors.primaryText;
        const labelLeft = Math.min(Math.max(n.x - LABEL_W / 2, 0), Math.max(width - LABEL_W, 0));
        const circle = (
          <Pressable
            testID={`lesson-node-${n.lesson.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${t(`kavanah.status.${status}`)}`}
            accessibilityState={{ disabled: status === 'locked' }}
            disabled={status === 'locked'}
            style={{
              position: 'absolute',
              left: n.x - NODE / 2,
              top: n.y - NODE / 2,
              width: NODE,
              height: NODE,
              borderRadius: NODE / 2,
              backgroundColor: bg,
              borderWidth: status === 'current' ? 4 : 2,
              borderColor: status === 'current' ? colors.accent : colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: fg, fontSize: theme.font.lg, fontWeight: '700' }}>
              {status === 'completed' ? '✓' : n.number}
            </Text>
          </Pressable>
        );
        return (
          <View key={n.lesson.id} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} pointerEvents="box-none">
            {status === 'locked' ? (
              circle
            ) : (
              <Link href={{ pathname: '/kavanah/[lessonId]', params: { lessonId: n.lesson.id } }} asChild>
                {circle}
              </Link>
            )}
            <View style={{ position: 'absolute', left: labelLeft, top: n.y + NODE / 2 + 4, width: LABEL_W }}>
              <Text
                numberOfLines={2}
                style={{
                  color: status === 'locked' ? colors.textMuted : colors.text,
                  fontSize: theme.font.sm,
                  fontWeight: status === 'current' ? '700' : '400',
                  textAlign: 'center',
                  writingDirection: he ? 'rtl' : 'ltr',
                }}
              >
                {title}
              </Text>
            </View>
          </View>
        );
      })}

      <Text
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: goal.y + 32,
          textAlign: 'center',
          color: colors.accent,
          fontSize: theme.font.md,
          fontWeight: '700',
        }}
      >
        {t('kavanah.goal')}
      </Text>
    </View>
  );
}
