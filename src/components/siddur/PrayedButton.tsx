import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Pressable, Text, View } from 'react-native';

import { isDone, XP_RULES, type ProgressAction, type Service } from '../../lib/progress';
import { civilDay } from '../../lib/time';
import { useProgress } from '../../state/progress';
import { useSettings } from '../../state/settings';
import { useStreak } from '../../state/streak';
import { useTheme } from '../../theme/ThemeProvider';

type Props = { service: Service };

/**
 * "I davened …" at the end of a service: prayerMarked XP (once per service per day) and
 * today counted for the joint streak.
 */
export function PrayedButton({ service }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, font, radius } = theme;
  const timeZone = useSettings((s) => s.location?.timeZone);
  const progress = useProgress((s) => s.progress);
  const recordAction = useProgress((s) => s.recordAction);
  const dispatch = useStreak((s) => s.dispatch);
  const [gained, setGained] = useState(0);
  // Rests at 1 so a service already marked today shows without animating.
  const [pop] = useState(() => new Animated.Value(1));
  const [scale] = useState(() => pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }));

  const action: ProgressAction = { type: 'prayerMarked', service };
  // Today at the chosen location (device zone until one is set), as on the home screen.
  const today = civilDay(new Date(), timeZone);
  const done = isDone(progress, action, today);
  const name = t(`siddur.services.${service}`);

  const mark = () => {
    const result = recordAction(action, today);
    dispatch({ type: 'dayCompleted', day: today, by: 'me' });
    recordAction({ type: 'dayCompleted' }, today);
    setGained(result.gained);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
  };

  return (
    <View style={{ padding: spacing.lg, alignItems: 'center' }}>
      {done ? (
        <Animated.View testID="prayed-done" style={{ alignItems: 'center', opacity: pop, transform: [{ scale }] }}>
          <Text style={{ color: colors.success, fontSize: font.lg, fontWeight: '700' }}>
            {t('siddur.prayed.done', { service: name })}
          </Text>
          {gained ? (
            <Text testID="prayed-xp" style={{ color: colors.accent, fontSize: font.md, fontWeight: '700' }}>
              {t('siddur.prayed.xp', { xp: gained })}
            </Text>
          ) : null}
        </Animated.View>
      ) : (
        <Pressable
          testID="prayed-mark"
          accessibilityRole="button"
          accessibilityHint={t('siddur.prayed.xp', { xp: XP_RULES.prayerMarked })}
          onPress={mark}
          style={{
            backgroundColor: colors.primary,
            borderRadius: radius.pill,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          }}
        >
          <Text style={{ color: colors.primaryText, fontSize: font.md, fontWeight: '700' }}>
            {t('siddur.prayed.mark', { service: name })}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
