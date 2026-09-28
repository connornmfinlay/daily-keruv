import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text } from 'react-native';

import type { Lang } from '../lib/calendar';
import type { Fact, Tradition } from '../lib/daily';
import { getGuide, type GuideSection } from '../lib/guide';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from './Card';
import { FactCard } from './FactCard';

type Props = {
  section: GuideSection;
  /** The fact of the day; sections without one leave it out. */
  fact?: Fact;
  tradition: Tradition;
  lang: Lang;
  /** Extra cards shown between the fact and the topic list. */
  children?: ReactNode;
};

/** A guide tab: optional fact of the day, optional extra cards, then the list of topics. */
export function GuideScreen({ section, fact, tradition, lang, children }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const topics = getGuide(section, tradition);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ paddingTop: theme.spacing.md }}
    >
      {fact ? (
        <FactCard title={t(`guide.fact.${section}`)} fact={fact} lang={lang} testID={`${section}-fact-card`} />
      ) : null}
      {children}
      <Card title={t('guide.topics')} testID={`${section}-topics`}>
        {topics.map((topic) => (
          <Link
            key={topic.id}
            href={{ pathname: '/topic/[section]/[id]', params: { section, id: topic.id } }}
            asChild
          >
            <Pressable
              testID={`topic-${topic.id}`}
              accessibilityRole="link"
              style={{
                paddingVertical: theme.spacing.sm,
                borderBottomColor: theme.colors.border,
                borderBottomWidth: 1,
              }}
            >
              <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
                {lang === 'he' ? topic.titleHe : topic.titleEn}
              </Text>
            </Pressable>
          </Link>
        ))}
      </Card>
    </ScrollView>
  );
}
