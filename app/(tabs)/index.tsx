import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { FactCard } from '../../src/components/FactCard';
import { HolidayCard } from '../../src/components/HolidayCard';
import { JerusalemBackdrop } from '../../src/components/JerusalemBackdrop';
import { MitzvahCard } from '../../src/components/MitzvahCard';
import { OmerCard } from '../../src/components/OmerCard';
import { ParshaCard } from '../../src/components/ParshaCard';
import { RecapLink } from '../../src/components/RecapLink';
import { SearchButton } from '../../src/components/SearchButton';
import { StreakCard } from '../../src/components/StreakCard';
import { TodaysLearningCard } from '../../src/components/TodaysLearningCard';
import { ZmanimCard } from '../../src/components/ZmanimCard';
import { hebrewDateFor } from '../../src/lib/calendar';
import { getFactOfDay, getMitzvahOfDay } from '../../src/lib/daily';
import { homeLines } from '../../src/lib/personalDates';
import { civilDay, hourIn, localNoon } from '../../src/lib/time';
import { usePersonalDates } from '../../src/state/personalDates';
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
  const savedDates = usePersonalDates((s) => s.entries);

  // "Today" is the civil day at the chosen location (device zone until one is set).
  const timeZone = location?.timeZone;
  const today = civilDay(now, timeZone);
  const todayDate = localNoon(today);
  const daily = getFactOfDay(today, tradition);
  // Saved dates are private: names are shown here on this device only.
  const [ty, tm, td] = today.split('-').map(Number);
  const dateLines = homeLines(savedDates, { y: ty, m: tm, d: td });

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
          {hebrewDateFor(now, lang, location)}
        </Text>
        {dateLines.map((line) => (
          <Text key={line.id} testID={`home-date-${line.id}`} style={{ color: theme.colors.text, fontSize: theme.font.md }}>
            {t(
              line.kind === 'yahrzeit'
                ? `personalDates.home.yahrzeit${line.when === 'tonight' ? 'Tonight' : 'Today'}`
                : `personalDates.home.${line.kind}Today`,
              { name: line.name },
            )}
          </Text>
        ))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
          {(
            [
              ['home-compass-button', '/compass', t('compass.open')],
              ['home-calendar-button', '/calendar', t('jcal.open')],
            ] as const
          ).map(([testID, href, label]) => (
            <Link key={testID} href={href} asChild>
              <Pressable
                testID={testID}
                accessibilityRole="button"
                style={{
                  paddingVertical: theme.spacing.sm,
                  paddingHorizontal: theme.spacing.md,
                  borderRadius: theme.radius.pill,
                  borderWidth: 1,
                  borderColor: theme.colors.accent,
                  backgroundColor: theme.colors.surface,
                }}
              >
                <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
                  {label}
                </Text>
              </Pressable>
            </Link>
          ))}
          <Link href="/search" asChild>
            <SearchButton />
          </Link>
          <RecapLink today={today} />
        </View>
      </View>
      <ZmanimCard now={now} location={location} lang={lang} />
      <OmerCard now={now} />
      <HolidayCard now={now} lang={lang} />
      <MitzvahCard
        mitzvah={getMitzvahOfDay(today, tradition)}
        tradition={tradition}
        lang={lang}
        today={today}
      />
      <FactCard
        title={t(`home.facts.${daily.kind}`)}
        fact={daily.fact}
        lang={lang}
        today={today}
        testID={`${daily.kind}-fact-card`}
      />
      <TodaysLearningCard />
      <StreakCard today={today} />
      <ParshaCard date={todayDate} israel={location?.israel ?? false} lang={lang} />
    </ScrollView>
  );
}
