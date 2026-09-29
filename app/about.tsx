import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { useTheme } from '../src/theme/ThemeProvider';

const CREDITS = ['sefaria', 'metsudah', 'veshinantam', 'edot', 'wikisource', 'books', 'hebcal', 'fonts'] as const;

export default function AboutScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const name = Constants.expoConfig?.name ?? 'Daily Keruv';
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
    >
      <View style={{ alignItems: 'center', gap: theme.spacing.xs }}>
        <Text
          accessibilityRole="header"
          style={{ color: theme.colors.primary, fontSize: theme.font.xl, fontWeight: '700' }}
        >
          {name}
        </Text>
        <Text testID="about-version" style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
          {t('about.version', { version })}
        </Text>
        <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>{t('about.tagline')}</Text>
      </View>
      <Text
        accessibilityRole="header"
        style={{ color: theme.colors.text, fontSize: theme.font.lg, fontWeight: '600' }}
      >
        {t('about.sources')}
      </Text>
      {CREDITS.map((id) => (
        <View
          key={id}
          testID={`credit-${id}`}
          style={{
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderWidth: 1,
            borderRadius: theme.radius.md,
            padding: theme.spacing.md,
            gap: theme.spacing.xs,
          }}
        >
          <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '700' }}>
            {t(`about.${id}.name`)}
          </Text>
          <Text style={{ color: theme.colors.text, fontSize: theme.font.sm, lineHeight: 20 }}>
            {t(`about.${id}.body`)}
          </Text>
        </View>
      ))}
      <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>{t('about.rabbi')}</Text>
    </ScrollView>
  );
}
