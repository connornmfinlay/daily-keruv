import { Link } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { Lang } from '../lib/calendar';
import type { Tradition } from '../lib/daily';
import { getGuideTopic, getKashrutQuestions } from '../lib/guide';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';

type Props = { tradition: Tradition; lang: Lang };

/** Common kashrut questions, each opening to a short answer and a link to the related topic. */
export function KashrutQuestionsCard({ tradition, lang }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [open, setOpen] = useState<string | null>(null);

  return (
    <Card title={t('guide.questions.title')} testID="kashrut-questions-card">
      <CardText muted>{t('guide.questions.intro')}</CardText>
      {getKashrutQuestions(tradition).map((q) => {
        const on = open === q.id;
        const topic = q.topic ? getGuideTopic('kashrut', q.topic, tradition) : null;
        return (
          <View
            key={q.id}
            style={{ borderBottomColor: theme.colors.border, borderBottomWidth: 1, paddingBottom: theme.spacing.sm }}
          >
            <Pressable
              testID={`question-${q.id}`}
              accessibilityRole="button"
              accessibilityState={{ expanded: on }}
              onPress={() => setOpen(on ? null : q.id)}
              style={{ flexDirection: 'row', gap: theme.spacing.sm, paddingVertical: theme.spacing.xs }}
            >
              <Text style={{ flex: 1, color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
                {lang === 'he' ? q.qHe : q.qEn}
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.md }}>{on ? '−' : '+'}</Text>
            </Pressable>
            {on ? (
              <View testID={`answer-${q.id}`} style={{ gap: theme.spacing.xs }}>
                <CardText>{lang === 'he' ? q.aHe : q.aEn}</CardText>
                {q.source ? <CardText muted>{t('guide.source', { source: q.source })}</CardText> : null}
                {topic ? (
                  <Link
                    href={{ pathname: '/topic/[section]/[id]', params: { section: 'kashrut', id: topic.id } }}
                    asChild
                  >
                    <Pressable testID={`question-more-${q.id}`} accessibilityRole="link">
                      <Text style={{ color: theme.colors.primary, fontSize: theme.font.sm, fontWeight: '600' }}>
                        {t('guide.questions.moreAbout', {
                          topic: lang === 'he' ? topic.titleHe : topic.titleEn,
                        })}
                      </Text>
                    </Pressable>
                  </Link>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}
