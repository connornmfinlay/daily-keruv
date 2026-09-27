import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { PathMap } from '../../src/components/kavanah/PathMap';
import { ProgressRing } from '../../src/components/kavanah/ProgressRing';
import { foundationsPath, nextLesson, pathProgress } from '../../src/lib/kavanah';
import { useProgress } from '../../src/state/progress';
import { useSettings } from '../../src/state/settings';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function KavanahScreen() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const completed = useProgress((s) => s.completedLessons);
  const he = lang === 'he';
  const path = foundationsPath;
  const prog = pathProgress(path, completed);
  const next = nextLesson(path, completed);
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: theme.spacing.xl }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          padding: theme.spacing.md,
          margin: theme.spacing.md,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: theme.radius.lg,
        }}
      >
        <ProgressRing fraction={prog.fraction} testID="kavanah-path-ring">
          <Text style={{ color: colors.text, fontSize: theme.font.md, fontWeight: '700' }}>
            {Math.round(prog.fraction * 100)}%
          </Text>
        </ProgressRing>
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <Text accessibilityRole="header" style={[{ color: colors.text, fontSize: theme.font.lg, fontWeight: '700' }, dir]}>
            {he ? path.titleHe : path.titleEn}
          </Text>
          <Text style={[{ color: colors.textMuted, fontSize: theme.font.sm }, dir]}>
            {he ? path.descriptionHe : path.descriptionEn}
          </Text>
          <Text testID="kavanah-path-progress" style={[{ color: colors.accent, fontSize: theme.font.sm, fontWeight: '700' }, dir]}>
            {t('kavanah.pathProgress', { completed: prog.completed, total: prog.total })}
          </Text>
          <Text style={[{ color: colors.text, fontSize: theme.font.sm }, dir]}>
            {next ? t('kavanah.continue', { title: he ? next.titleHe : next.titleEn }) : t('kavanah.pathDone')}
          </Text>
        </View>
      </View>
      <PathMap path={path} completed={completed} lang={lang} />
    </ScrollView>
  );
}
