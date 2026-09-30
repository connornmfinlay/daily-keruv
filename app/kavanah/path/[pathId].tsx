import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { PathMap } from '../../../src/components/kavanah/PathMap';
import { findPath } from '../../../src/lib/kavanah';
import { useProgress } from '../../../src/state/progress';
import { useSettings } from '../../../src/state/settings';
import { useTheme } from '../../../src/theme/ThemeProvider';

export default function KavanahPathScreen() {
  const { pathId } = useLocalSearchParams<{ pathId: string }>();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const setKavanahPathId = useSettings((s) => s.setKavanahPathId);
  const completed = useProgress((s) => s.completedLessons);
  const path = findPath(String(pathId ?? ''));

  useEffect(() => {
    if (path) setKavanahPathId(path.id);
  }, [path, setKavanahPathId]);

  if (!path) {
    return (
      <View style={{ flex: 1, padding: theme.spacing.md, backgroundColor: theme.colors.background }}>
        <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>{t('kavanah.pathNotFound')}</Text>
      </View>
    );
  }
  const he = lang === 'he';
  return (
    <>
      <Stack.Screen options={{ title: he ? path.titleHe : path.titleEn }} />
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        contentContainerStyle={{ paddingBottom: theme.spacing.xl }}
      >
        <PathMap path={path} completed={completed} lang={lang} />
      </ScrollView>
    </>
  );
}
