import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { getNextPrayer, getZmanim, type Lang, type ZmanKey } from '../lib/calendar';
import { formatTime } from '../lib/time';
import type { Location } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';

type Props = { now: Date; location: Location | null; lang: Lang };

/** Compact list shown on Home; the full table belongs on a zmanim screen. */
const COMPACT: { key: ZmanKey; label: string }[] = [
  { key: 'sunrise', label: 'home.zmanim.sunrise' },
  { key: 'sofZmanShmaGRA', label: 'home.zmanim.sofZmanShma' },
  { key: 'sunset', label: 'home.zmanim.sunset' },
  { key: 'tzeit', label: 'home.zmanim.tzeit' },
];

export function ZmanimCard({ now, location, lang }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();

  if (!location) {
    return (
      <Card title={t('home.zmanim.title')} testID="zmanim-card">
        <CardText>{t('home.zmanim.noLocation')}</CardText>
        <Link href="/settings" asChild>
          <Pressable testID="zmanim-open-settings" accessibilityRole="link">
            <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
              {t('home.zmanim.openSettings')}
            </Text>
          </Pressable>
        </Link>
      </Card>
    );
  }

  const time = (d: Date | null) => (d ? formatTime(d, location.timeZone, lang) : t('home.zmanim.none'));
  const zmanim = getZmanim(now, location);
  const next = getNextPrayer(now, location);
  let nextLine = t('home.zmanim.unavailable');
  if (next) {
    const inProgress = now.getTime() >= next.startsAt.getTime();
    nextLine = t(inProgress ? 'home.zmanim.current' : 'home.zmanim.next', {
      prayer: t(`home.prayer.${next.prayer}`),
      time: time(inProgress ? next.endsAt : next.startsAt),
    });
  }

  return (
    <Card title={t('home.zmanim.title')} testID="zmanim-card">
      <CardText strong>{nextLine}</CardText>
      {COMPACT.map(({ key, label }) => (
        <View
          key={key}
          style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}
        >
          <CardText muted>{t(label)}</CardText>
          <CardText>{time(zmanim[key])}</CardText>
        </View>
      ))}
    </Card>
  );
}
