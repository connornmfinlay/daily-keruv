import { useTranslation } from 'react-i18next';

import type { Lang } from '../lib/calendar';
import type { Fact } from '../lib/daily';
import { Card, CardText } from './Card';

type Props = { title: string; fact: Fact; lang: Lang; testID?: string };

export function FactCard({ title, fact, lang, testID }: Props) {
  const { t } = useTranslation();
  return (
    <Card title={title} testID={testID}>
      <CardText>{fact[lang]}</CardText>
      {fact.source ? (
        <CardText muted>{t('home.facts.source', { source: fact.source })}</CardText>
      ) : null}
    </Card>
  );
}
