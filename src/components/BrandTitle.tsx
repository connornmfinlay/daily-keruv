import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { Logo } from './Logo';

/** Header title: the Logo mark next to the app name. */
export function BrandTitle() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <View
      testID="brand-title"
      style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
    >
      <Logo variant="mark" size={28} />
      <Text
        accessibilityRole="header"
        style={{ color: theme.colors.text, fontSize: 17, fontWeight: '600' }}
      >
        {t('app.name')}
      </Text>
    </View>
  );
}
