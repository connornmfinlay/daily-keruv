import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Pressable, Text, View } from 'react-native';

import { useProgress } from '../state/progress';
import { useStreak } from '../state/streak';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';

type Props = { today: string };

export function StreakCard({ today }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const current = useStreak((s) => s.current);
  const best = useStreak((s) => s.best);
  const shabbatot = useStreak((s) => s.shabbatotKept);
  const lastCountedDay = useStreak((s) => s.lastCountedDay);
  const dispatch = useStreak((s) => s.dispatch);
  const recordAction = useProgress((s) => s.recordAction);
  const done = lastCountedDay !== null && lastCountedDay >= today;

  // The check pops in (overshooting spring) when today is marked done; it rests at 1 so an
  // already-done day (e.g. after the store rehydrates) shows without animating.
  const [pop] = useState(() => new Animated.Value(1));
  const [scale] = useState(() => pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }));

  const markDone = () => {
    dispatch({ type: 'dayCompleted', day: today, by: 'me' });
    recordAction({ type: 'dayCompleted' }, today);
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
  };

  const stat = (label: string, value: number, testID: string) => (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text testID={testID} style={{ color: theme.colors.text, fontSize: theme.font.xl, fontWeight: '700' }}>
        {value}
      </Text>
      <CardText muted>{label}</CardText>
    </View>
  );

  return (
    <Card title={t('home.streak.title')} testID="streak-card">
      <View style={{ flexDirection: 'row' }}>
        {stat(t('home.streak.current'), current, 'streak-current')}
        {stat(t('home.streak.best'), best, 'streak-best')}
        {stat(t('home.streak.shabbatot'), shabbatot, 'streak-shabbatot')}
      </View>
      {done ? (
        <Animated.View
          testID="streak-done"
          style={{
            alignSelf: 'center',
            opacity: pop,
            transform: [{ scale }],
          }}
        >
          <Text style={{ color: theme.colors.success, fontSize: theme.font.lg, fontWeight: '700' }}>
            {t('home.streak.done')}
          </Text>
        </Animated.View>
      ) : (
        <Pressable
          testID="streak-mark-done"
          accessibilityRole="button"
          onPress={markDone}
          style={{
            alignSelf: 'center',
            backgroundColor: theme.colors.primary,
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
          }}
        >
          <Text style={{ color: theme.colors.primaryText, fontSize: theme.font.md, fontWeight: '600' }}>
            {t('home.streak.markDone')}
          </Text>
        </Pressable>
      )}
    </Card>
  );
}
