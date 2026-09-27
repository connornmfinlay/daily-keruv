import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';

import { RestScreen } from '../src/components/RestScreen';
import '../src/i18n';
import { useAppLifecycle } from '../src/state/useAppLifecycle';
import { useReminderScheduler } from '../src/state/useReminderScheduler';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';

function ThemedStack() {
  const { theme, scheme } = useTheme();
  const { t } = useTranslation();
  const restWindow = useAppLifecycle();
  useReminderScheduler(restWindow === null);
  if (restWindow) {
    return (
      <>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <RestScreen kind={restWindow.kind} />
      </>
    );
  }
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.text,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: t('settings.title') }} />
        <Stack.Screen name="compass" options={{ title: t('compass.title') }} />
        <Stack.Screen name="reminders" options={{ title: t('reminders.title') }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ThemedStack />
    </ThemeProvider>
  );
}
