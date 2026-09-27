import { Text } from 'react-native';

import { useTheme } from '../../src/theme/ThemeProvider';

export default function LearnScreen() {
  const { colors } = useTheme().theme;
  return <Text style={{ color: colors.text }}>Learn</Text>;
}
