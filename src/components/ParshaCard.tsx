import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { getParsha, type Lang } from '../lib/calendar';
import { holidayTitle } from '../lib/holidays';
import { formatReadingRefs, getParshaWeek, holidayReadingSummary, loadParsha } from '../lib/parsha';
import { Card, CardText } from './Card';

type Props = { date: Date; israel: boolean; lang: Lang };

export function ParshaCard({ date, israel, lang }: Props) {
  const { t } = useTranslation();
  const parsha = getParsha(date, israel, lang);
  const week = getParshaWeek(date, israel);
  const reading = parsha ? null : week.reading;
  const recaps = week.ids.flatMap((id) => {
    const p = loadParsha(id);
    return p ? [lang === 'he' ? p.recapHe : p.recapEn] : [];
  });
  const summary = reading ? holidayReadingSummary(reading, lang) : null;
  return (
    <Link href="/parsha" asChild>
      <Pressable testID="parsha-card-link" accessibilityRole="button">
        <Card title={t('home.parsha.title')} testID="parsha-card">
          {parsha ? (
            <>
              <CardText strong>{parsha.name}</CardText>
              {lang === 'he' ? null : <CardText muted>{parsha.nameHe}</CardText>}
              {recaps.map((recap, i) => (
                <CardText key={i} lines={recaps.length > 1 ? 4 : 6}>
                  {recap}
                </CardText>
              ))}
            </>
          ) : reading ? (
            <>
              <CardText strong>{t('home.parsha.holidayNamed', { holiday: holidayTitle(reading.holidayId, lang) })}</CardText>
              {reading.refs.length > 0 ? (
                <CardText muted>{t('home.parsha.reading', { ref: formatReadingRefs(reading, lang) })}</CardText>
              ) : null}
              {summary ? <CardText lines={6}>{summary}</CardText> : null}
            </>
          ) : (
            <CardText>{t('home.parsha.holiday')}</CardText>
          )}
          <CardText muted>{t('home.parsha.open')}</CardText>
        </Card>
      </Pressable>
    </Link>
  );
}
