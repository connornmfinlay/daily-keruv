import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { FactCard } from '../../src/components/FactCard';
import { JerusalemBackdrop } from '../../src/components/JerusalemBackdrop';
import { LevelCard } from '../../src/components/LevelCard';
import { MitzvahCard } from '../../src/components/MitzvahCard';
import { ParshaCard } from '../../src/components/ParshaCard';
import { StreakCard } from '../../src/components/StreakCard';
import { ZmanimCard } from '../../src/components/ZmanimCard';
import { getHebrewDate } from '../../src/lib/calendar';
import { getKashrutFact, getMitzvahOfDay, getShabbatFact } from '../../src/lib/daily';
import { civilDay, hourIn, localNoon } from '../../src/lib/time';
import { useSettings } from '../../src/state/settings';
import { useTheme } from '../../src/theme/ThemeProvider';

/** The current time, refreshed every minute so the next prayer stays current. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function greetingKey(hour: number): string {
  if (hour < 5) return 'home.greeting.night';
  if (hour < 12) return 'home.greeting.morning';
  if (hour < 17) return 'home.greeting.afternoon';
  if (hour < 22) return 'home.greeting.evening';
  return 'home.greeting.night';
}

export default function HomeScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const location = useSettings((s) => s.location);
  const now = useNow();

  // "Today" is the civil day at the chosen location (device zone until one is set).
  const timeZone = location?.timeZone;
  const today = civilDay(now, timeZone);
  const todayDate = localNoon(today);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <JerusalemBackdrop />
      <View style={{ padding: theme.spacing.md, gap: theme.spacing.xs }}>
        <Text
          testID="home-greeting"
          style={{ color: theme.colors.text, fontSize: theme.font.xl, fontWeight: '600' }}
        >
          {t(greetingKey(hourIn(now, timeZone)))}
        </Text>
        <Text testID="home-hebrew-date" style={{ color: theme.colors.textMuted, fontSize: theme.font.md }}>
          {getHebrewDate(todayDate, lang)}
        </Text>
        <Link href="/compass" asChild>
          <Pressable
            testID="home-compass-button"
            accessibilityRole="button"
            style={{
              alignSelf: 'flex-start',
              marginTop: theme.spacing.sm,
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.pill,
              borderWidth: 1,
              borderColor: theme.colors.accent,
              backgroundColor: theme.colors.surface,
            }}
          >
            <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
              {t('compass.open')}
            </Text>
          </Pressable>
        </Link>
      </View>
      <ZmanimCard now={now} location={location} lang={lang} />
      <MitzvahCard mitzvah={getMitzvahOfDay(today, tradition)} tradition={tradition} lang={lang} today={today} />
      <FactCard
        title={t('home.facts.shabbat')}
        fact={getShabbatFact(today, tradition)}
        lang={lang}
        today={today}
        testID="shabbat-fact-card"
      />
      <FactCard
        title={t('home.facts.kashrut')}
        fact={getKashrutFact(today, tradition)}
        lang={lang}
        today={today}
        testID="kashrut-fact-card"
      />
      <StreakCard today={today} />
      <LevelCard />
      <ParshaCard date={todayDate} israel={location?.israel ?? false} lang={lang} />
    </ScrollView>
  );
}
