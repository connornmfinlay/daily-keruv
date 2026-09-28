import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { FamilyGate } from '../../src/components/family/FamilyGate';
import { useTheme } from '../../src/theme/ThemeProvider';

/**
 * Every private family purity screen sits behind this one gate: redirected away when the
 * Settings switch is off, and behind the optional lock when it is on. Deep links cannot skip it.
 */
export default function FamilyPurityLayout() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <FamilyGate>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.text,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ title: t('fp.home.title') }} />
        <Stack.Screen name="intro" options={{ title: t('fp.menu.intro') }} />
        <Stack.Screen name="entry" options={{ title: t('fp.entry.addTitle') }} />
        <Stack.Screen name="customs" options={{ title: t('fp.customs.title') }} />
        <Stack.Screen name="converter" options={{ title: t('fp.converter.title') }} />
        <Stack.Screen name="reminders" options={{ title: t('fp.reminders.title') }} />
        <Stack.Screen name="history" options={{ title: t('fp.history.title') }} />
        <Stack.Screen name="privacy" options={{ title: t('fp.privacy.title') }} />
      </Stack>
    </FamilyGate>
  );
}
