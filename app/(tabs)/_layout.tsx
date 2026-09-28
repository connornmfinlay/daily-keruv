import { Link, Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { BrandTitle } from '../../src/components/BrandTitle';
import { SettingsButton } from '../../src/components/SettingsButton';
import { BookIcon } from '../../src/components/siddur/BookIcon';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function TabLayout() {
  const { colors } = useTheme().theme;
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          headerTitle: () => <BrandTitle />,
          headerRight: () => (
            <Link href="/settings" asChild>
              <SettingsButton />
            </Link>
          ),
        }}
      />
      <Tabs.Screen
        name="siddur"
        options={{
          title: t('tabs.siddur'),
          tabBarIcon: ({ color, size }) => <BookIcon color={color} size={size} />,
        }}
      />
      <Tabs.Screen name="learn"options={{ title: t('tabs.learn') }} />
      <Tabs.Screen name="kavanah" options={{ title: t('tabs.kavanah') }} />
      <Tabs.Screen name="shabbat" options={{ title: t('tabs.shabbat') }} />
      <Tabs.Screen name="kashrut" options={{ title: t('tabs.kashrut') }} />
    </Tabs>
  );
}
