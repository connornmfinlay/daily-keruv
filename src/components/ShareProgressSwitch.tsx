import { useTranslation } from 'react-i18next';
import { Switch, Text, View } from 'react-native';

import { setShareProgress } from '../state/progressShare';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';

/** "Show my progress to friends": on by default; turning it off deletes the shared numbers. */
export function ShareProgressSwitch({ testID = 'share-progress-switch' }: { testID?: string }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const on = useSettings((s) => s.shareProgress);
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.text, fontSize: theme.font.md, flex: 1 }}>{t('friends.sharing.label')}</Text>
        <Switch
          testID={testID}
          value={on}
          onValueChange={(v) => void setShareProgress(v)}
          accessibilityLabel={t('friends.sharing.label')}
        />
      </View>
      <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>{t('friends.sharing.help')}</Text>
    </View>
  );
}
