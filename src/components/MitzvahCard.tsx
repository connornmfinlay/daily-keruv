import { useTranslation } from 'react-i18next';

import type { Lang } from '../lib/calendar';
import type { Mitzvah, Tradition } from '../lib/daily';
import { Card, CardText } from './Card';

type Props = { mitzvah: Mitzvah; tradition: Tradition; lang: Lang };

export function MitzvahCard({ mitzvah, tradition, lang }: Props) {
  const { t } = useTranslation();
  const note = mitzvah.traditionNote?.[tradition]?.[lang];
  return (
    <Card title={t('home.mitzvah.title')} testID="mitzvah-card">
      <CardText strong>{lang === 'he' ? mitzvah.titleHe : mitzvah.titleEn}</CardText>
      <CardText>{lang === 'he' ? mitzvah.summaryHe : mitzvah.summaryEn}</CardText>
      {note ? <CardText>{note}</CardText> : null}
      <CardText muted>{t('home.mitzvah.source', { source: mitzvah.source })}</CardText>
    </Card>
  );
}
