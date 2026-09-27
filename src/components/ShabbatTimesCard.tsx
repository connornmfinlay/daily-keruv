import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { Lang } from '../lib/calendar';
import { upcomingShabbat } from '../lib/shabbat';
import { formatDayTime } from '../lib/time';
import type { Location } from '../state/settings';
import { useStreak } from '../state/streak';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';

type Props = {
  now: Date;
  location: Location | null;
  lang: Lang;
  candleLightingMinutes: number;
  havdalahMinutes: number;
};

/** This week's candle lighting and havdalah for the saved location, plus the Shabbatot kept counter. */
export function ShabbatTimesCard({ now, location, lang, candleLightingMinutes, havdalahMinutes }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const kept = useStreak((s) => s.shabbatotKept);

  const counter = (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: theme.spacing.sm }}>
      <Text testID="shabbat-kept" style={{ color: theme.colors.text, fontSize: theme.font.xl, fontWeight: '700' }}>
        {kept}
      </Text>
      <CardText muted>{t('guide.thisWeek.kept')}</CardText>
    </View>
  );

  if (!location) {
    return (
      <Card title={t('guide.thisWeek.title')} testID="shabbat-times-card">
        <CardText>{t('guide.thisWeek.noLocation')}</CardText>
        <Link href="/settings" asChild>
          <Pressable testID="shabbat-open-settings" accessibilityRole="link">
            <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
              {t('guide.thisWeek.openSettings')}
            </Text>
          </Pressable>
        </Link>
        {counter}
      </Card>
    );
  }

  const window = upcomingShabbat(now, location, { candleLightingMinutes, havdalahMinutes });
  const title = window.kind === 'both' ? t('guide.thisWeek.titleYomTov') : t('guide.thisWeek.title');
  const row = (label: string, date: Date, testID: string) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <CardText>{label}</CardText>
      <Text testID={testID} style={{ color: theme.colors.text, fontSize: theme.font.md, fontWeight: '600' }}>
        {formatDayTime(date, location.timeZone, lang)}
      </Text>
    </View>
  );

  return (
    <Card title={title} testID="shabbat-times-card">
      {row(t('guide.thisWeek.candles'), window.start, 'shabbat-candles')}
      {row(t('guide.thisWeek.havdalah'), window.end, 'shabbat-havdalah')}
      {counter}
    </Card>
  );
}
