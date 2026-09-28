import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { LEVELS, levelFor, progressToNext } from '../lib/progress';
import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';
import { CardText } from './Card';
import { ProgressRing } from './kavanah/ProgressRing';

/**
 * Current level on the journey to Jerusalem, with a ring towards the next one. Opens /progress.
 * Sits inside the streak card on Home, so there is one progress card, not two.
 */
export function LevelSummary() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const xp = useProgress((s) => s.progress.xp);
  const level = levelFor(xp);
  const next = LEVELS[level.index + 1];

  return (
    <Link href="/progress" asChild>
      <Pressable testID="level-card" accessibilityRole="button" accessibilityHint={t('home.level.open')}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.md,
          }}
        >
          <ProgressRing fraction={progressToNext(xp)} size={72} stroke={7} testID="level-ring">
            <Text
              style={{
                color: theme.colors.accent,
                fontSize: theme.font.lg,
                fontWeight: '800',
              }}
            >
              {level.index + 1}
            </Text>
          </ProgressRing>
          <View style={{ flex: 1, gap: theme.spacing.xs }}>
            <CardText strong>{he ? level.name.he : level.name.en}</CardText>
            <Text testID="level-xp" style={{ color: theme.colors.text, fontSize: theme.font.md }}>
              {t('home.level.xp', { xp })}
            </Text>
            <CardText muted>
              {next
                ? t('home.level.toNext', {
                    xp: next.minXp - xp,
                    name: he ? next.name.he : next.name.en,
                  })
                : t('home.level.top')}
            </CardText>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}
