import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Pressable, Text, View } from 'react-native';

import { NUDGE_KINDS, type NudgeKind } from '../lib/nudges';
import { completedToday, getPartnerSync, usePartner } from '../state/partner';
import { usePartnerName, withPartnerName } from './partnerName';
import { isRestNow } from '../state/restGuard';
import { useProgress } from '../state/progress';
import { useStreak } from '../state/streak';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';
import { LevelSummary } from './LevelSummary';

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
  const paired = usePartner((s) => s.paired);
  const myLastDay = usePartner((s) => s.myLastDay);
  const partnerLastDay = usePartner((s) => s.partnerLastDay);
  const nudge = usePartner((s) => s.nudge);
  const lastNudgeDay = usePartner((s) => s.lastNudgeDay);
  const nudgesEnabled = usePartner((s) => s.nudgesEnabled);
  const partnerName = usePartnerName();
  const together = completedToday({ myLastDay, partnerLastDay }, today);
  // Together, the joint day may already count (the partner did it); still let me mark mine.
  const done = paired ? together.me : lastCountedDay !== null && lastCountedDay >= today;

  // The check pops in (overshooting spring) when today is marked done; it rests at 1 so an
  // already-done day (e.g. after the store rehydrates) shows without animating.
  const [pop] = useState(() => new Animated.Value(1));
  const [scale] = useState(() => pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }));

  const markDone = () => {
    dispatch({ type: 'dayCompleted', day: today, by: 'me' });
    // Show my part of "together" straight away; the sync confirms it.
    if (paired) usePartner.getState().applyInfo({ myLastDay: today });
    recordAction({ type: 'dayCompleted' }, today);
    pop.setValue(0);
    Animated.spring(pop, {
      toValue: 1,
      friction: 4,
      tension: 120,
      useNativeDriver: true,
    }).start();
  };

  // Nudges are never shown or sent during Shabbat / Yom Tov.
  const nudgesOn = paired && nudgesEnabled && !isRestNow();
  const incoming = nudgesOn && !together.me ? nudge : null;
  const canNudge = nudgesOn && !together.partner;
  const sentToday = lastNudgeDay !== null && lastNudgeDay >= today;

  const sendNudge = (kind: NudgeKind) => {
    const sync = getPartnerSync();
    if (!sync) return;
    // The service records the send (and the one-a-day limit) and updates the store.
    void sync.sendNudge(kind);
  };
  const dismissNudge = () => {
    if (!nudge) return;
    usePartner.getState().applyInfo({ nudge: null });
    void getPartnerSync()?.dismissNudge(nudge.id);
  };

  const stat = (label: string, value: number, testID: string) => (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text
        testID={testID}
        style={{
          color: theme.colors.text,
          fontSize: theme.font.xl,
          fontWeight: '700',
        }}
      >
        {value}
      </Text>
      <CardText muted>{label}</CardText>
    </View>
  );

  const avatar = (who: 'me' | 'partner') => {
    const on = together[who];
    return (
      <View
        testID={`streak-avatar-${who}`}
        accessibilityLabel={
          who === 'partner' && partnerName ? partnerName : t(`home.streak.together.${who}Name`)
        }
        accessibilityState={{ checked: on }}
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderColor: on ? theme.colors.success : theme.colors.border,
          backgroundColor: on ? theme.colors.success : theme.colors.surface,
        }}
      >
        <Text
          style={{
            color: on ? theme.colors.surface : theme.colors.textMuted,
            fontWeight: '700',
          }}
        >
          {who === 'partner' && partnerName
            ? Array.from(partnerName)[0].toUpperCase()
            : t(`home.streak.together.${who}`)}
        </Text>
      </View>
    );
  };
  const togetherStatus = together.me
    ? together.partner
      ? 'both'
      : 'mine'
    : together.partner
      ? 'theirs'
      : 'none';

  return (
    <Card title={t('home.streak.title')} testID="streak-card">
      {paired ? (
        <View
          testID="streak-together"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
          }}
        >
          {avatar('me')}
          {avatar('partner')}
          <View style={{ flex: 1 }}>
            <CardText muted>{t('home.streak.together.label')}</CardText>
            <Text
              testID="streak-together-status"
              style={{ color: theme.colors.text, fontSize: theme.font.md }}
            >
              {togetherStatus === 'mine' || togetherStatus === 'theirs'
                ? withPartnerName(t, `home.streak.together.${togetherStatus}`, partnerName)
                : t(`home.streak.together.${togetherStatus}`)}
            </Text>
          </View>
        </View>
      ) : null}
      {incoming ? (
        <View
          testID="streak-nudge-received"
          style={{
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderWidth: 1,
            borderRadius: theme.radius.md,
            padding: theme.spacing.sm,
            gap: theme.spacing.xs,
          }}
        >
          <CardText muted>{withPartnerName(t, 'partner.nudge.received', partnerName)}</CardText>
          <Text testID="streak-nudge-message" style={{ color: theme.colors.text, fontSize: theme.font.md }}>
            {t(`partner.nudge.kinds.${incoming.kind}`)}
          </Text>
          <Pressable testID="streak-nudge-dismiss" accessibilityRole="button" onPress={dismissNudge}>
            <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
              {t('partner.nudge.dismiss')}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {canNudge && sentToday ? (
        <CardText muted>{t('partner.nudge.sent')}</CardText>
      ) : canNudge ? (
        <View testID="streak-nudge-send" style={{ gap: theme.spacing.xs }}>
          <CardText muted>{t('partner.nudge.send')}</CardText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
            {NUDGE_KINDS.map((kind) => (
              <Pressable
                key={kind}
                testID={`streak-nudge-${kind}`}
                accessibilityRole="button"
                onPress={() => sendNudge(kind)}
                style={{
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                  borderRadius: theme.radius.pill,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.xs,
                }}
              >
                <Text style={{ color: theme.colors.text, fontSize: theme.font.sm }}>
                  {t(`partner.nudge.kinds.${kind}`)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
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
          <Text
            style={{
              color: theme.colors.success,
              fontSize: theme.font.lg,
              fontWeight: '700',
            }}
          >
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
          <Text
            style={{
              color: theme.colors.primaryText,
              fontSize: theme.font.md,
              fontWeight: '600',
            }}
          >
            {t('home.streak.markDone')}
          </Text>
        </Pressable>
      )}
      <View
        style={{
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          paddingTop: theme.spacing.md,
        }}
      >
        <LevelSummary />
      </View>
    </Card>
  );
}
