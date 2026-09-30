import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ProgressRing } from '../../src/components/kavanah/ProgressRing';
import { PATHS, currentPath, pathProgress } from '../../src/lib/kavanah';
import { useProgress } from '../../src/state/progress';
import { useSettings } from '../../src/state/settings';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function KavanahScreen() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const router = useRouter();
  const lang = useSettings((s) => s.language);
  const chosenId = useSettings((s) => s.kavanahPathId);
  const setKavanahPathId = useSettings((s) => s.setKavanahPathId);
  const completed = useProgress((s) => s.completedLessons);
  const he = lang === 'he';
  const current = currentPath(chosenId, completed);
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: theme.spacing.xl }}>
      {PATHS.map((path) => {
        const prog = pathProgress(path, completed);
        const action =
          prog.total > 0 && prog.completed === prog.total ? 'done' : prog.completed > 0 ? 'continue' : 'start';
        const title = he ? path.titleHe : path.titleEn;
        return (
          <Pressable
            key={path.id}
            testID={`kavanah-path-${path.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${title}. ${t(`kavanah.action.${action}`)}`}
            onPress={() => {
              setKavanahPathId(path.id);
              router.push({ pathname: '/kavanah/path/[pathId]', params: { pathId: path.id } });
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.md,
              padding: theme.spacing.md,
              marginHorizontal: theme.spacing.md,
              marginTop: theme.spacing.md,
              backgroundColor: colors.surface,
              borderColor: path.id === current.id ? colors.accent : colors.border,
              borderWidth: path.id === current.id ? 2 : 1,
              borderRadius: theme.radius.lg,
            }}
          >
            <ProgressRing fraction={prog.fraction} testID={`kavanah-path-ring-${path.id}`}>
              <Text style={{ color: colors.text, fontSize: theme.font.md, fontWeight: '700' }}>
                {Math.round(prog.fraction * 100)}%
              </Text>
            </ProgressRing>
            <View style={{ flex: 1, gap: theme.spacing.xs }}>
              <Text accessibilityRole="header" style={[{ color: colors.text, fontSize: theme.font.lg, fontWeight: '700' }, dir]}>
                {title}
              </Text>
              <Text style={[{ color: colors.textMuted, fontSize: theme.font.sm }, dir]}>
                {he ? path.descriptionHe : path.descriptionEn}
              </Text>
              <Text testID={`kavanah-path-progress-${path.id}`} style={[{ color: colors.accent, fontSize: theme.font.sm, fontWeight: '700' }, dir]}>
                {t('kavanah.pathProgress', { completed: prog.completed, total: prog.total })}
              </Text>
              <Text style={[{ color: colors.text, fontSize: theme.font.sm, fontWeight: '700' }, dir]}>
                {t(`kavanah.action.${action}`)}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
