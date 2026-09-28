import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { getOmerStatus, omerKey } from '../lib/omer';
import { isInRestWindow } from '../lib/shabbat';
import { useOmer } from '../state/omer';
import { useSettings } from '../state/settings';
import { Card, CardText } from './Card';

/**
 * Home card for counting the Omer. It appears only on the 49 nights of the Omer, once
 * nightfall has begun the count, and never during Shabbat or Yom Tov.
 */
export function OmerCard({ now }: { now: Date }) {
  const { t } = useTranslation();
  const location = useSettings((s) => s.location);
  const candleLightingMinutes = useSettings((s) => s.candleLightingMinutes);
  const havdalahMinutes = useSettings((s) => s.havdalahMinutes);
  const counted = useOmer((s) => s.counted);
  if (!location) return null;
  const status = getOmerStatus(now, location);
  if (!status || !status.afterTzeit) return null;
  if (isInRestWindow(now, location, { candleLightingMinutes, havdalahMinutes })) return null;
  const done = !!counted[omerKey(status.year, status.night)];
  return (
    <Link href="/omer" asChild>
      <Pressable testID="omer-card-link" accessibilityRole="button">
        <Card title={t('omer.homeTitle')} testID="omer-card">
          <CardText strong>
            {done ? t('omer.homeDone', { night: status.night }) : t('omer.homeBody', { night: status.night })}
          </CardText>
          <CardText muted>{t('omer.homeOpen')}</CardText>
        </Card>
      </Pressable>
    </Link>
  );
}
