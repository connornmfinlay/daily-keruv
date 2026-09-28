import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { getMitzvah } from '../../src/lib/daily';
import { useSettings } from '../../src/state/settings';
import { useTheme } from '../../src/theme/ThemeProvider';

/** One mitzvah from the list, opened from search. */
export default function MitzvahScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const mitzvah = getMitzvah(String(id ?? ''));
  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const note = mitzvah?.traditionNote?.[tradition]?.[lang];

  return (
    <>
      <Stack.Screen options={{ title: mitzvah ? (he ? mitzvah.titleHe : mitzvah.titleEn) : '' }} />
      <ScrollView
        testID="mitzvah-screen"
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        contentContainerStyle={{ padding: theme.spacing.md }}
      >
        {mitzvah ? (
          <View
            style={{
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderWidth: 1,
              borderRadius: theme.radius.md,
              padding: theme.spacing.md,
              gap: theme.spacing.sm,
            }}
          >
            <Text accessibilityRole="header" style={{ color: theme.colors.text, fontSize: theme.font.xl, fontWeight: '600', ...dir }}>
              {he ? mitzvah.titleHe : mitzvah.titleEn}
            </Text>
            <Text style={{ color: theme.colors.text, fontSize: theme.font.md, lineHeight: theme.font.md * 1.5, ...dir }}>
              {he ? mitzvah.summaryHe : mitzvah.summaryEn}
            </Text>
            {note ? (
              <Text style={{ color: theme.colors.text, fontSize: theme.font.md, lineHeight: theme.font.md * 1.5, ...dir }}>
                {note}
              </Text>
            ) : null}
            <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, ...dir }}>
              {t('home.mitzvah.source', { source: mitzvah.source })}
            </Text>
          </View>
        ) : (
          <Text testID="mitzvah-not-found" style={{ color: theme.colors.text, fontSize: theme.font.md, ...dir }}>
            {t('search.mitzvahNotFound')}
          </Text>
        )}
      </ScrollView>
    </>
  );
}
