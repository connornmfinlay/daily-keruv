import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';

type Props = {
  title: string;
  children: ReactNode;
  testID?: string;
};

/** Themed surface with a small gold heading, used for the home screen cards. */
export function Card({ title, children, testID }: Props) {
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      style={{
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.md,
        padding: theme.spacing.md,
        marginHorizontal: theme.spacing.md,
        marginBottom: theme.spacing.md,
        gap: theme.spacing.sm,
      }}
    >
      <Text
        accessibilityRole="header"
        style={{ color: theme.colors.accent, fontSize: theme.font.sm, fontWeight: '700' }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Body text in the card's theme. */
export function CardText({ children, muted, strong }: { children: ReactNode; muted?: boolean; strong?: boolean }) {
  const { theme } = useTheme();
  return (
    <Text
      style={{
        color: muted ? theme.colors.textMuted : theme.colors.text,
        fontSize: strong ? theme.font.lg : muted ? theme.font.sm : theme.font.md,
        fontWeight: strong ? '600' : '400',
      }}
    >
      {children}
    </Text>
  );
}
