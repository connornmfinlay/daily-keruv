import { ScrollView } from 'react-native';

import { PartnerPanel } from '../src/components/PartnerPanel';
import { useTheme } from '../src/theme/ThemeProvider';

export default function PartnerScreen() {
  const { theme } = useTheme();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <PartnerPanel />
    </ScrollView>
  );
}
