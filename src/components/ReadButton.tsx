import { Pressable, Text } from 'react-native';

import { isDone, type ProgressAction } from '../lib/progress';
import { useProgress } from '../state/progress';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  action: ProgressAction;
  today: string;
  label: string;
  doneLabel: string;
  testID: string;
  /** Called right after the tap is recorded (used to offer an optional journal line). */
  onRead?: () => void;
};

/** "I read it" tap on a home card: awards the action's XP once per day, then shows as read. */
export function ReadButton({ action, today, label, doneLabel, testID, onRead }: Props) {
  const { theme } = useTheme();
  const done = useProgress((s) => isDone(s.progress, action, today));
  const recordAction = useProgress((s) => s.recordAction);

  if (done) {
    return (
      <Text testID={`${testID}-done`} style={{ color: theme.colors.success, fontSize: theme.font.sm, fontWeight: '600' }}>
        {doneLabel}
      </Text>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={() => {
        recordAction(action, today);
        onRead?.();
      }}
      style={{
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.xs,
      }}
    >
      <Text style={{ color: theme.colors.primary, fontSize: theme.font.sm, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}
