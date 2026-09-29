import { Link, usePathname } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import type { ReaderContext } from '../lib/textStyle';
import { useTheme } from '../theme/ThemeProvider';
import { QuickTextSheet } from './QuickTextSheet';
import { SettingsButton } from './SettingsButton';

/** The settings cog; hidden on the settings screen itself. Used by the shared stack `screenOptions`. */
export function HeaderSettingsCog() {
  const pathname = usePathname();
  if (pathname === '/settings') return null;
  return (
    <Link href="/settings" asChild>
      <SettingsButton />
    </Link>
  );
}

/** Header of a reader: the quick "Aa" text menu for that reader, then the settings cog. */
export function ReaderHeaderRight({ context }: { context: ReaderContext }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        testID="aa-button"
        accessibilityRole="button"
        accessibilityLabel={t('quickText.open')}
        hitSlop={8}
        onPress={() => setOpen(true)}
        style={{ paddingHorizontal: theme.spacing.sm }}
      >
        <Text style={{ color: theme.colors.text, fontSize: theme.font.lg, fontWeight: '700' }}>Aa</Text>
      </Pressable>
      <HeaderSettingsCog />
      {open ? <QuickTextSheet context={context} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
