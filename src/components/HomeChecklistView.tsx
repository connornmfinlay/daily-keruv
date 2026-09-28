import { Link } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Lang } from '../lib/calendar';
import type { Tradition } from '../lib/daily';
import { getHomeChecklist, homeChecklistProgress } from '../lib/homeChecklist';
import { useHomeChecklist } from '../state/homeChecklist';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';

/** The home setup checklist: every item is optional, with a one-line reason. No XP, no deadlines. */
export function HomeChecklistView({ lang, tradition }: { lang: Lang; tradition: Tradition }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const done = useHomeChecklist((s) => s.done);
  const toggle = useHomeChecklist((s) => s.toggle);
  const { done: count, total } = homeChecklistProgress(done, tradition);
  const complete = total > 0 && count === total;

  const onToggle = (id: string) => {
    toggle(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ paddingTop: theme.spacing.md }}
    >
      <Card title={t('homeChecklist.title')} testID="home-checklist-intro">
        <CardText>{t('homeChecklist.intro')}</CardText>
        <Text
          testID="home-checklist-progress"
          style={{
            color: complete ? theme.colors.success : theme.colors.text,
            fontSize: theme.font.md,
            fontWeight: '700',
          }}
        >
          {complete ? t('homeChecklist.complete') : t('homeChecklist.progress', { done: count, total })}
        </Text>
      </Card>
      {getHomeChecklist(tradition).map((group) => (
        <Card key={group.id} title={lang === 'he' ? group.titleHe : group.titleEn} testID={`home-group-${group.id}`}>
          {group.items.map((item) => {
            const on = done[item.id] === true;
            return (
              <Pressable
                key={item.id}
                testID={`home-item-${item.id}`}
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
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>
                    {lang === 'he' ? item.he : item.en}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
                    {lang === 'he' ? item.whyHe : item.whyEn}
                  </Text>
                </View>
              </Pressable>
            );
          })}
          {(group.links ?? []).map((link) => (
            <Link
              key={`${link.section}/${link.id}`}
              href={{ pathname: '/topic/[section]/[id]', params: { section: link.section, id: link.id } }}
              asChild
            >
              <Pressable testID={`home-link-${link.section}-${link.id}`} accessibilityRole="link">
                <Text style={{ color: theme.colors.primary, fontSize: theme.font.sm, fontWeight: '600' }}>
                  {lang === 'he' ? link.he : link.en}
                </Text>
              </Pressable>
            </Link>
          ))}
        </Card>
      ))}
    </ScrollView>
  );
}
