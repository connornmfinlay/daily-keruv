import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import { isRecapDay } from '../lib/weeklyRecap';
import { useTheme } from '../theme/ThemeProvider';

/** A small link to the weekly recap on the Home screen, shown on Fridays only. */
export function RecapLink({ today }: { today: string }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  if (!isRecapDay(today)) return null;
  return (
    <Link href="/recap" asChild>
      <Pressable
        testID="home-recap-link"
        accessibilityRole="link"
        style={{
          paddingVertical: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          borderColor: theme.colors.accent,
          backgroundColor: theme.colors.surface,
        }}
      >
        <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
          {t('recap.open')}
        </Text>
      </Pressable>
    </Link>
  );
}
