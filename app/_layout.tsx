// Per-weight imports so only these two weights are bundled.
import { FrankRuhlLibre_400Regular } from '@expo-google-fonts/frank-ruhl-libre/400Regular';
import { FrankRuhlLibre_700Bold } from '@expo-google-fonts/frank-ruhl-libre/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { CelebrationModal } from '../src/components/CelebrationModal';
import { RestScreen } from '../src/components/RestScreen';
import '../src/i18n';
import { startPartnerSync } from '../src/state/partner';
import { startSharedNotes } from '../src/state/sharedNotes';
import { useAppLifecycle } from '../src/state/useAppLifecycle';
import { useReminderScheduler } from '../src/state/useReminderScheduler';
import { useSettings } from '../src/state/settings';
import { HeaderSettingsCog } from '../src/components/ReaderHeaderRight';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';

// Queue this device's streak events for the partner from the start (a no-op without config).
startPartnerSync();
startSharedNotes();

/** True once the persisted settings (including `onboarded`) have loaded from storage. */
function useSettingsHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useSettings.persist.onFinishHydration(onChange),
    () => useSettings.persist.hasHydrated(),
  );
}

function ThemedStack() {
  const { theme, scheme } = useTheme();
  const { t } = useTranslation();
  const restWindow = useAppLifecycle();
  const hydrated = useSettingsHydrated();
  const onboarded = useSettings((s) => s.onboarded);
  useReminderScheduler(restWindow === null);
  if (restWindow) {
    return (
      <>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <RestScreen kind={restWindow.kind} />
      </>
    );
  }
  // Wait for stored settings so returning users never flash the onboarding flow.
  if (!hydrated) return null;
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.text,
          // The settings cog on every stack header; readers add their own Aa button next to it.
          headerRight: () => <HeaderSettingsCog />,
          // Screens opened from the tabs would otherwise be labelled with the route name "(tabs)".
          headerBackTitle: t('nav.back'),
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ title: t('settings.title') }} />
          <Stack.Screen name="compass" options={{ title: t('compass.title') }} />
          <Stack.Screen name="text-style" options={{ title: t('textStyle.title') }} />
          <Stack.Screen name="about" options={{ title: t('about.title') }} />
          <Stack.Screen name="partner" options={{ title: t('partner.title') }} />
          <Stack.Screen name="friends" options={{ title: t('friends.title') }} />
          <Stack.Screen name="reminders" options={{ title: t('reminders.title') }} />
          <Stack.Screen name="progress" options={{ title: t('progress.title') }} />
          <Stack.Screen name="parsha" options={{ title: t('parsha.title') }} />
          <Stack.Screen name="omer" options={{ title: t('omer.title') }} />
          <Stack.Screen name="calendar" options={{ title: t('jcal.title') }} />
          <Stack.Screen name="journal" options={{ title: t('journal.title') }} />
          <Stack.Screen name="dates" options={{ title: t('personalDates.title') }} />
          <Stack.Screen name="refuah-names" options={{ title: t('refuah.title') }} />
          <Stack.Screen name="home-checklist" options={{ title: t('homeChecklist.title') }} />
          <Stack.Screen name="search" options={{ title: t('search.title') }} />
          <Stack.Screen name="recap" options={{ title: t('recap.title') }} />
          <Stack.Screen name="mitzvot" options={{ title: t('mitzvot.title') }} />
          <Stack.Screen name="notes" options={{ title: t('notes.title') }} />
          <Stack.Screen name="tanakh/index" options={{ title: t('tanakh.title') }} />
          <Stack.Screen name="tanakh/[book]" />
          <Stack.Screen name="tanakh/[book]/[chapter]" />
          <Stack.Screen name="mitzvah/[id]" />
          <Stack.Screen name="family-purity" options={{ headerShown: false }} />
          <Stack.Screen name="kavanah/[lessonId]" />
          <Stack.Screen name="kavanah/path/[pathId]" />
          <Stack.Screen name="siddur/[service]" />
          <Stack.Screen name="topic/[section]/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
      <CelebrationModal />
    </>
  );
}

export default function RootLayout() {
  // The one bundled Hebrew reading font (OFL). Not awaited: only reading text uses it,
  // and it falls back to the system font for the moment it takes to load.
  useFonts({ FrankRuhlLibre_400Regular, FrankRuhlLibre_700Bold });
  return (
    <ThemeProvider>
      <ThemedStack />
    </ThemeProvider>
  );
}
