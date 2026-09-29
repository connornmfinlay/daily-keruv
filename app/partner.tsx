import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { SettingsLink } from '../src/components/FormControls';
import { PartnerPanel } from '../src/components/PartnerPanel';
import { useTheme } from '../src/theme/ThemeProvider';

export default function PartnerScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <PartnerPanel />
      <View style={{ marginTop: theme.spacing.lg }}>
        <SettingsLink href="/friends" label={t('settings.friends.open')} testID="open-friends" />
      </View>
    </ScrollView>
  );
}
