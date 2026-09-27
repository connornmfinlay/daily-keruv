import { useTranslation } from 'react-i18next';
import { ScrollView, Text } from 'react-native';

import { JerusalemBackdrop } from '../../src/components/JerusalemBackdrop';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function HomeScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <JerusalemBackdrop />
      <Text
        style={{
          color: theme.colors.text,
          fontSize: theme.font.xl,
          fontWeight: '600',
          padding: theme.spacing.md,
        }}
      >
        {t('screens.home.title')}
      </Text>
    </ScrollView>
  );
}
