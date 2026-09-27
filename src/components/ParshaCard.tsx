import { useTranslation } from 'react-i18next';

import { getParsha, type Lang } from '../lib/calendar';
import { Card, CardText } from './Card';

type Props = { date: Date; israel: boolean; lang: Lang };

export function ParshaCard({ date, israel, lang }: Props) {
  const { t } = useTranslation();
  const parsha = getParsha(date, israel, lang);
  return (
    <Card title={t('home.parsha.title')} testID="parsha-card">
      {parsha ? (
        <>
          <CardText strong>{parsha.name}</CardText>
          {lang === 'he' ? null : <CardText muted>{parsha.nameHe}</CardText>}
        </>
      ) : (
        <CardText>{t('home.parsha.holiday')}</CardText>
      )}
    </Card>
  );
}
