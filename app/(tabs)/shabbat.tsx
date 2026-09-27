import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { useTheme } from '../../src/theme/ThemeProvider';

export default function ShabbatScreen() {
  const { colors } = useTheme().theme;
  const { t } = useTranslation();
  return <Text style={{ color: colors.text }}>{t('screens.shabbat.title')}</Text>;
}
