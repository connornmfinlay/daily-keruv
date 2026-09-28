import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, Text, View } from 'react-native';

import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';
import { CelebrationBurst } from './kavanah/CelebrationBurst';

/** Shows each queued level-up or new badge once, one at a time, until dismissed. */
export function CelebrationModal() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const current = useProgress((s) => s.celebrations[0]);
  const dismiss = useProgress((s) => s.dismissCelebration);

  useEffect(() => {
    if (current) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [current]);

  if (!current) return null;
  const title = current.kind === 'level' ? t('celebration.level') : t('celebration.badge');
  const name = current.kind === 'level' ? current.level.name : current.badge.name;
  const body =
    current.kind === 'level'
      ? t('celebration.levelBody', { name: he ? name.he : name.en })
      : he
        ? current.badge.description.he
        : current.badge.description.en;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={dismiss}>
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: theme.spacing.lg,
          backgroundColor: 'rgba(0,0,0,0.45)',
        }}
      >
        <View
          testID="celebration-modal"
          accessibilityViewIsModal
          style={{
            width: '100%',
            maxWidth: 360,
            alignItems: 'center',
            gap: theme.spacing.md,
            padding: theme.spacing.lg,
            borderRadius: theme.radius.lg,
            borderWidth: 1,
            borderColor: colors.accent,
            backgroundColor: colors.surface,
          }}
        >
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <CelebrationBurst key={current.kind === 'level' ? `level-${current.level.index}` : current.badge.id} size={180} />
            <Text style={{ position: 'absolute', color: colors.accent, fontSize: 48 }}>★</Text>
          </View>
          <Text accessibilityRole="header" style={{ color: colors.accent, fontSize: theme.font.lg, fontWeight: '800' }}>
            {title}
          </Text>
          <Text testID="celebration-name" style={{ color: colors.text, fontSize: theme.font.xl, fontWeight: '700', textAlign: 'center' }}>
            {he ? name.he : name.en}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: theme.font.md, textAlign: 'center' }}>{body}</Text>
          <Pressable
            testID="celebration-continue"
            accessibilityRole="button"
            onPress={dismiss}
            style={{
              backgroundColor: colors.primary,
              borderRadius: theme.radius.pill,
              paddingVertical: theme.spacing.sm + 4,
              paddingHorizontal: theme.spacing.xl,
            }}
          >
            <Text style={{ color: colors.primaryText, fontSize: theme.font.md, fontWeight: '700' }}>
              {t('celebration.continue')}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
