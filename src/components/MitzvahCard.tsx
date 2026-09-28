import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Lang } from '../lib/calendar';
import type { Mitzvah, Tradition } from '../lib/daily';
import { Card, CardText } from './Card';
import { JournalPrompt } from './JournalPrompt';
import { ReadButton } from './ReadButton';

type Props = { mitzvah: Mitzvah; tradition: Tradition; lang: Lang; today: string };

export function MitzvahCard({ mitzvah, tradition, lang, today }: Props) {
  const { t } = useTranslation();
  const [prompting, setPrompting] = useState(false);
  const note = mitzvah.traditionNote?.[tradition]?.[lang];
  return (
    <Card title={t('home.mitzvah.title')} testID="mitzvah-card">
      <CardText strong>{lang === 'he' ? mitzvah.titleHe : mitzvah.titleEn}</CardText>
      <CardText>{lang === 'he' ? mitzvah.summaryHe : mitzvah.summaryEn}</CardText>
      {note ? <CardText>{note}</CardText> : null}
      <CardText muted>{t('home.mitzvah.source', { source: mitzvah.source })}</CardText>
      <ReadButton
        action={{ type: 'mitzvahRead', mitzvahId: mitzvah.id }}
        today={today}
        label={t('home.mitzvah.read')}
        doneLabel={t('home.mitzvah.readDone')}
        testID="mitzvah-read"
        onRead={() => setPrompting(true)}
      />
      {prompting ? <JournalPrompt kind="mitzvah" refId={mitzvah.id} day={today} /> : null}
    </Card>
  );
}
