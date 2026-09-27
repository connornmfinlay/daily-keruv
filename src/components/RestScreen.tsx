import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { RestKind } from '../lib/shabbat';
import { useTheme } from '../theme/ThemeProvider';

type Props = { kind: RestKind };

/** Full-screen, gentle message shown instead of the app when opened on Shabbat or Yom Tov. */
export function RestScreen({ kind }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const text = { color: theme.colors.text, fontSize: theme.font.md, textAlign: 'center' as const };
  return (
    <View
      testID="rest-screen"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: theme.spacing.xl,
        gap: theme.spacing.lg,
        backgroundColor: theme.colors.background,
      }}
    >
      <Text
        accessibilityRole="header"
        style={{ color: theme.colors.accent, fontSize: theme.font.xxl, fontWeight: '700', textAlign: 'center' }}
      >
        {kind === 'yomtov' ? t('rest.titleYomTov') : t('rest.title')}
      </Text>
      <Text style={text}>{t('rest.body')}</Text>
      <Text style={{ ...text, color: theme.colors.textMuted }}>{t('rest.close')}</Text>
    </View>
  );
}
