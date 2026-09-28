import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { BADGES } from '../lib/progress';
import { localNoon } from '../lib/time';
import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';

function formatDay(day: string, he: boolean): string {
  return new Intl.DateTimeFormat(he ? 'he-IL' : 'en-US', { dateStyle: 'medium' }).format(localNoon(day));
}

/** All badges: earned ones in colour with the day earned, locked ones greyed with how to earn them. */
export function BadgeGrid() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const earned = useProgress((s) => s.progress.badges);
  const dates = useProgress((s) => s.badgeDates);

  return (
    <View testID="badge-grid" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
      {BADGES.map((b) => {
        const has = earned.includes(b.id);
        const date = dates[b.id];
        return (
          <View
            key={b.id}
            testID={`badge-${b.id}`}
            accessibilityLabel={`${he ? b.name.he : b.name.en}: ${has ? t('progress.earned') : t('progress.locked')}`}
            style={{
              width: '48%',
              flexGrow: 1,
              alignItems: 'center',
              gap: theme.spacing.xs,
              padding: theme.spacing.sm,
              borderRadius: theme.radius.md,
              borderWidth: 1,
              borderColor: has ? colors.accent : colors.border,
              backgroundColor: has ? colors.surface : colors.surfaceAlt,
              opacity: has ? 1 : 0.6,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: has ? colors.accent : colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: has ? colors.primaryText : colors.textMuted, fontSize: theme.font.lg }}>
                {has ? '★' : '☆'}
              </Text>
            </View>
            <Text
              style={{
                color: has ? colors.primary : colors.textMuted,
                fontSize: theme.font.md,
                fontWeight: '700',
                textAlign: 'center',
              }}
            >
              {he ? b.name.he : b.name.en}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: theme.font.sm, textAlign: 'center' }}>
              {he ? b.description.he : b.description.en}
            </Text>
            <Text
              testID={`badge-${b.id}-status`}
              style={{ color: has ? colors.success : colors.textMuted, fontSize: theme.font.sm, fontWeight: '600' }}
            >
              {has
                ? date
                  ? t('progress.earnedOn', { date: formatDay(date, he) })
                  : t('progress.earned')
                : t('progress.locked')}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
