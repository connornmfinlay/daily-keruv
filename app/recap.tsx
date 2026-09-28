import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Card } from '../src/components/Card';
import { formatJournalDay } from '../src/lib/journal';
import { buildWeeklyRecap, type RecapCounts } from '../src/lib/weeklyRecap';
import { civilDay } from '../src/lib/time';
import { useProgress } from '../src/state/progress';
import { useSettings } from '../src/state/settings';
import { useStreak } from '../src/state/streak';
import { useTheme } from '../src/theme/ThemeProvider';

const ITEMS: (keyof RecapCounts)[] = ['mitzvot', 'chunks', 'lessons', 'prayers'];

/** The calm Friday recap: this week's activity, one encouraging line, and the rest reminder. */
export default function RecapScreen() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const done = useProgress((s) => s.progress.done);
  const current = useStreak((s) => s.current);
  const best = useStreak((s) => s.best);
  const graceUsedWeek = useStreak((s) => s.graceUsedWeek);
  const dir = { writingDirection: lang === 'he' ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  const today = civilDay(new Date(), timeZone);
  const recap = buildWeeklyRecap({ today, done, streak: { current, best, graceUsedWeek } });
  // Only what happened is listed; nothing is shown for categories with no activity.
  const shown = ITEMS.filter((k) => recap.counts[k] > 0);
  const body = { color: colors.text, fontSize: theme.font.md } as const;

  return (
    <ScrollView
      testID="recap-screen"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingVertical: theme.spacing.md }}
    >
      <Card title={t('recap.title')}>
        <Text style={[{ color: colors.textMuted, fontSize: theme.font.sm }, dir]}>
          {t('recap.intro')} {t('recap.range', { from: formatJournalDay(recap.weekStart, lang), to: formatJournalDay(recap.weekEnd, lang) })}
        </Text>
        <Text testID="recap-message" style={[{ ...body, fontWeight: '600' }, dir]}>
          {t(`recap.message.${recap.message}`)}
        </Text>
        {shown.map((k) => (
          <View
            key={k}
            testID={`recap-${k}`}
            style={{ flexDirection: 'row', justifyContent: 'space-between' }}
          >
            <Text style={[body, dir]}>{t(`recap.${k}`)}</Text>
            <Text style={{ ...body, fontWeight: '700' }}>{recap.counts[k]}</Text>
          </View>
        ))}
        {recap.xp > 0 ? (
          <View testID="recap-xp" style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[body, dir]}>{t('recap.xp')}</Text>
            <Text style={{ ...body, fontWeight: '700' }}>{recap.xp}</Text>
          </View>
        ) : null}
        {recap.streak > 0 ? (
          <Text testID="recap-streak" style={[body, dir]}>
            {t('recap.streak', { count: recap.streak })}
          </Text>
        ) : null}
        {recap.graceUsed ? (
          <Text testID="recap-grace" style={[{ color: colors.textMuted, fontSize: theme.font.sm }, dir]}>
            {t('recap.graceUsed')}
          </Text>
        ) : null}
      </Card>
      <Card title={t('recap.prepare')}>
        <Text testID="recap-rest" style={[body, dir]}>
          {t('recap.rest')}
        </Text>
        <Link href="/guide" asChild>
          <Pressable
            testID="recap-prepare-link"
            accessibilityRole="link"
            style={{
              alignSelf: 'flex-start',
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.pill,
              borderWidth: 1,
              borderColor: colors.accent,
              backgroundColor: colors.surface,
            }}
          >
            <Text style={{ color: colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
              {t('recap.prepare')}
            </Text>
          </Pressable>
        </Link>
      </Card>
    </ScrollView>
  );
}
