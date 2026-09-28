import { Text, View } from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';

export function StepHeader({ title, body }: { title: string; body?: string }) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text
        accessibilityRole="header"
        style={{ color: theme.colors.text, fontSize: theme.font.xl, fontWeight: '700' }}
      >
        {title}
      </Text>
      {body ? (
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.md, lineHeight: 22 }}>{body}</Text>
      ) : null}
    </View>
  );
}
