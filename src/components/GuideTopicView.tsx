import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import type { Lang } from '../lib/calendar';
import type { Tradition } from '../lib/daily';
import type { GuideTopic } from '../lib/guide';
import { useTheme } from '../theme/ThemeProvider';
import { CardText } from './Card';

type Props = { topic: GuideTopic | null; lang: Lang };

/** A guide topic's items, each with its source and (if tagged) the tradition it follows. */
export function GuideTopicView({ topic, lang }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();

  if (!topic) {
    return (
      <View style={{ padding: theme.spacing.md }}>
        <CardText>{t('guide.notFound')}</CardText>
      </View>
    );
  }

  const tag = (tradition: Tradition) => (
    <Text style={{ color: theme.colors.accent, fontSize: theme.font.sm, fontWeight: '700' }}>
      {t(`guide.tradition.${tradition}`)}
    </Text>
  );

  return (
    <ScrollView
      testID="guide-topic"
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
    >
      <Text
        accessibilityRole="header"
        style={{ color: theme.colors.text, fontSize: theme.font.xl, fontWeight: '600' }}
      >
        {lang === 'he' ? topic.titleHe : topic.titleEn}
      </Text>
      {topic.items.map((item, i) => (
        <View
          key={i}
          testID={`guide-item-${i}`}
          style={{
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderWidth: 1,
            borderRadius: theme.radius.md,
            padding: theme.spacing.md,
            gap: theme.spacing.xs,
          }}
        >
          {item.tradition ? tag(item.tradition) : null}
          <CardText>{item[lang]}</CardText>
          {item.source ? <CardText muted>{t('guide.source', { source: item.source })}</CardText> : null}
        </View>
      ))}
      <CardText muted>{t('guide.disclaimer')}</CardText>
    </ScrollView>
  );
}
