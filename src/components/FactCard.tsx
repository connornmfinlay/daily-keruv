import { useTranslation } from 'react-i18next';

import type { Lang } from '../lib/calendar';
import type { Fact } from '../lib/daily';
import { Card, CardText } from './Card';
import { ReadButton } from './ReadButton';

/** With `today`, shows an "I read it" tap that awards XP once per day. */
type Props = { title: string; fact: Fact; lang: Lang; testID?: string; today?: string };

export function FactCard({ title, fact, lang, testID, today }: Props) {
  const { t } = useTranslation();
  return (
    <Card title={title} testID={testID}>
      <CardText>{fact[lang]}</CardText>
      {fact.source ? (
        <CardText muted>{t('home.facts.source', { source: fact.source })}</CardText>
      ) : null}
      {today ? (
        <ReadButton
          action={{ type: 'factRead', factId: fact.id }}
          today={today}
          label={t('home.facts.read')}
          doneLabel={t('home.facts.readDone')}
          testID={`${testID ?? 'fact-card'}-read`}
        />
      ) : null}
    </Card>
  );
}
