import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { BadgeGrid } from '../src/components/BadgeGrid';
import { SettingsLink } from '../src/components/FormControls';
import { LEVELS, levelFor } from '../src/lib/progress';
import { useProgress } from '../src/state/progress';
import { useSettings } from '../src/state/settings';
import { useStreak } from '../src/state/streak';
import { useTheme } from '../src/theme/ThemeProvider';

export default function ProgressScreen() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const xp = useProgress((s) => s.progress.xp);
  const shabbatot = useStreak((s) => s.shabbatotKept);
  const best = useStreak((s) => s.best);
  const current = levelFor(xp);

  const heading = (text: string) => (
    <Text accessibilityRole="header" style={{ color: colors.accent, fontSize: theme.font.md, fontWeight: '700' }}>
      {text}
    </Text>
  );
  const stat = (label: string, value: number, testID: string) => (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text testID={testID} style={{ color: colors.text, fontSize: theme.font.xl, fontWeight: '700' }}>
        {value}
      </Text>
      <Text style={{ color: colors.textMuted, fontSize: theme.font.sm, textAlign: 'center' }}>{label}</Text>
    </View>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
    >
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {stat(t('progress.totalXp'), xp, 'progress-xp')}
        {stat(t('progress.shabbatot'), shabbatot, 'progress-shabbatot')}
        {stat(t('progress.bestStreak'), best, 'progress-best')}
      </View>

      {heading(t('progress.levels'))}
      <View testID="level-path" style={{ gap: theme.spacing.xs }}>
        {LEVELS.map((l) => {
          const isCurrent = l.index === current.index;
          const reached = l.index <= current.index;
          return (
            <View
              key={l.index}
              testID={`level-${l.index}`}
              accessibilityState={{ selected: isCurrent }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.sm,
                padding: theme.spacing.sm,
                borderRadius: theme.radius.md,
                borderWidth: isCurrent ? 2 : 1,
                borderColor: isCurrent ? colors.accent : colors.border,
                backgroundColor: isCurrent ? colors.surface : 'transparent',
                opacity: reached ? 1 : 0.6,
              }}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: reached ? colors.accent : colors.border,
                }}
              >
                <Text style={{ color: reached ? colors.primaryText : colors.textMuted, fontWeight: '700' }}>
                  {l.index + 1}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: theme.font.md, fontWeight: isCurrent ? '700' : '500' }}>
                  {he ? l.name.he : l.name.en}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: theme.font.sm }}>
                  {t('progress.levelFrom', { xp: l.minXp })}
                </Text>
              </View>
              {isCurrent ? (
                <Text testID="level-current" style={{ color: colors.accent, fontSize: theme.font.sm, fontWeight: '700' }}>
                  {t('progress.current')}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {heading(t('progress.badges'))}
      <BadgeGrid />

      <SettingsLink href="/journal" label={t('journal.open')} testID="open-journal" />
    </ScrollView>
  );
}
