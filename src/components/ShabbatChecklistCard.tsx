import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Lang } from '../lib/calendar';
import { checklistProgress, getChecklist } from '../lib/shabbatChecklist';
import { useShabbatChecklist } from '../state/shabbatChecklist';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';

type Props = {
  /** Identifies this Shabbat; ticks from another week are ignored. */
  weekKey: string;
  lang: Lang;
  /** True when the coming Shabbat runs into a Yom Tov. */
  yomTov?: boolean;
};

/** A tick-off list of what to prepare before Shabbat, reset for each new Shabbat. */
export function ShabbatChecklistCard({ weekKey, lang, yomTov }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const storedWeek = useShabbatChecklist((s) => s.weekKey);
  const stored = useShabbatChecklist((s) => s.done);
  const toggle = useShabbatChecklist((s) => s.toggle);
  const done = storedWeek === weekKey ? stored : {};
  const { done: count, total } = checklistProgress(done);
  const ready = count === total;

  const onToggle = (id: string) => {
    toggle(weekKey, id);
    const willBeReady = !done[id] && count + 1 === total;
    const haptic = willBeReady
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    haptic.catch(() => {});
  };

  return (
    <Card
      title={yomTov ? t('guide.checklist.titleYomTov') : t('guide.checklist.title')}
      testID="shabbat-checklist-card"
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <CardText muted>{t('guide.checklist.intro')}</CardText>
      </View>
      <Text
        testID="shabbat-checklist-progress"
        style={{ color: ready ? theme.colors.success : theme.colors.text, fontSize: theme.font.md, fontWeight: '700' }}
      >
        {ready ? t('guide.checklist.ready') : t('guide.checklist.progress', { done: count, total })}
      </Text>
      {getChecklist().map((group) => (
        <View key={group.id} style={{ gap: theme.spacing.xs }}>
          <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, fontWeight: '700', marginTop: theme.spacing.sm }}>
            {lang === 'he' ? group.titleHe : group.titleEn}
          </Text>
          {group.items.map((item) => {
            const on = done[item.id] === true;
            return (
              <Pressable
                key={item.id}
                testID={`checklist-${item.id}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => onToggle(item.id)}
                style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, paddingVertical: theme.spacing.xs }}
              >
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: theme.radius.sm,
                    borderWidth: 2,
                    borderColor: on ? theme.colors.primary : theme.colors.border,
                    backgroundColor: on ? theme.colors.primary : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {on ? (
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                      <Path d="m5 12.5 4.5 4.5L19 7" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  ) : null}
                </View>
                <Text
                  style={{
                    flex: 1,
                    color: on ? theme.colors.textMuted : theme.colors.text,
                    fontSize: theme.font.md,
                    textDecorationLine: on ? 'line-through' : 'none',
                  }}
                >
                  {lang === 'he' ? item.he : item.en}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Card>
  );
}
