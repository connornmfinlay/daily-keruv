import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { Button } from '../src/components/FormControls';
import omerContent from '../src/content/omer.json';
import {
  countedNights,
  getOmerStatus,
  currentOrNextOmerDates,
  omerCountText,
  omerKey,
  OMER_NIGHTS,
  omerTonightIsRest,
} from '../src/lib/omer';
import { isInRestWindow } from '../src/lib/shabbat';
import { useOmer } from '../src/state/omer';
import { useProgress } from '../src/state/progress';
import { useSettings } from '../src/state/settings';
import { useTheme } from '../src/theme/ThemeProvider';

/** The current time, refreshed every minute so the count flips at nightfall. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const WEEK = 7;

/** Counting the Omer: tonight's blessing and count, a tick, a 49-dot record and the customs. */
export default function OmerScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const location = useSettings((s) => s.location);
  const candleLightingMinutes = useSettings((s) => s.candleLightingMinutes);
  const havdalahMinutes = useSettings((s) => s.havdalahMinutes);
  const counted = useOmer((s) => s.counted);
  const markCounted = useOmer((s) => s.markCounted);
  const recordAction = useProgress((s) => s.recordAction);
  const now = useNow();

  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const heDir = { writingDirection: 'rtl', textAlign: 'center' } as const;
  const body = { color: theme.colors.text, fontSize: theme.font.md, lineHeight: theme.font.md * 1.5, ...dir };
  const muted = { color: theme.colors.textMuted, fontSize: theme.font.sm, lineHeight: theme.font.sm * 1.5, ...dir };
  const heading = { color: theme.colors.accent, fontSize: theme.font.sm, fontWeight: '700', ...dir } as const;
  const box = {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  } as const;
  const pick = (text: { en: string; he: string }) => (he ? text.he : text.en);
  const dateFmt = (d: Date) =>
    new Intl.DateTimeFormat(he ? 'he-IL' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);

  const container = (children: React.ReactNode) => (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
    >
      {children}
    </ScrollView>
  );

  if (!location) {
    return container(
      <View style={box}>
        <Text testID="omer-need-location" style={body}>
          {t('omer.needLocation')}
        </Text>
      </View>,
    );
  }

  const restOpts = { candleLightingMinutes, havdalahMinutes };
  const status = getOmerStatus(now, location);

  const missed = (
    <View testID="omer-missed" style={box}>
      <Text accessibilityRole="header" style={heading}>
        {t('omer.missedTitle')}
      </Text>
      {omerContent.missed[he ? 'he' : 'en'].map((p, i) => (
        <Text key={i} style={body}>
          {p}
        </Text>
      ))}
      <Text style={muted}>{pick(omerContent.sources)}</Text>
    </View>
  );

  const dates = currentOrNextOmerDates(now);
  const customs = (
    <View testID="omer-customs" style={box}>
      <Text accessibilityRole="header" style={heading}>
        {t('omer.mourningTitle')}
      </Text>
      <Text style={body}>{pick(omerContent.mourning.intro)}</Text>
      {(['ashkenazi', 'sephardi'] as const).map((tr) => (
        <View key={tr} testID={`omer-customs-${tr}`} style={{ gap: theme.spacing.xs }}>
          <Text style={{ ...muted, fontWeight: '700' }}>
            {t(`omer.${tr}`)}
            {tr === tradition ? ` · ${t('omer.yourTradition')}` : ''}
          </Text>
          <Text style={body}>{pick(omerContent.mourning[tr])}</Text>
        </View>
      ))}
      <Text style={muted}>
        {t('omer.mourningDates', {
          roshChodesh: dateFmt(dates.roshChodeshIyar),
          lag: dateFmt(dates.lagBaOmer),
          threeSivan: dateFmt(dates.threeSivan),
        })}
      </Text>
      <Text style={muted}>{pick(omerContent.mourning.ask)}</Text>
    </View>
  );

  if (!status) {
    return container(
      <>
        <View style={box}>
          <Text testID="omer-not-now" style={body}>
            {t('omer.notNow')}
          </Text>
          <Text style={muted}>{t('omer.nextStart', { date: dateFmt(dates.firstEvening) })}</Text>
        </View>
        {customs}
        {missed}
      </>,
    );
  }

  const inRest = isInRestWindow(now, location, restOpts) !== null;
  // Tonight's count falls in Shabbat / Yom Tov: it is said from a printed siddur.
  const restTonight = inRest || omerTonightIsRest(now, location, restOpts);
  const done = !!counted[omerKey(status.year, status.night)];
  const nights = new Set(countedNights(counted, status.year));

  const tick = () => {
    markCounted(status.year, status.night);
    const dayKey = `omer-${status.year}`;
    recordAction({ type: 'omerCounted', night: status.night }, dayKey);
    const all = countedNights(useOmer.getState().counted, status.year).length === OMER_NIGHTS;
    if (all) recordAction({ type: 'omerCompleted', year: status.year }, dayKey);
  };

  const hebrewCount = omerCountText(status.night, 'he', tradition);
  const showBlessing = status.afterTzeit;

  const dots = Array.from({ length: OMER_NIGHTS / WEEK }, (_, w) => (
    <View key={w} style={{ flexDirection: 'row', justifyContent: 'center', gap: theme.spacing.sm }}>
      {Array.from({ length: WEEK }, (_, d) => {
        const n = w * WEEK + d + 1;
        const on = nights.has(n);
        const current = n === status.night;
        return (
          <View
            key={n}
            testID={`omer-dot-${n}`}
            accessibilityLabel={`${n}`}
            accessibilityState={{ selected: on }}
            style={{
              width: 18,
              height: 18,
              borderRadius: 9,
              borderWidth: current ? 2 : 1,
              borderColor: current ? theme.colors.accent : theme.colors.border,
              backgroundColor: on ? theme.colors.success : 'transparent',
            }}
          />
        );
      })}
    </View>
  ));

  return container(
    <>
      <View style={box}>
        <Text testID="omer-night" accessibilityRole="header" style={{ ...heading, fontSize: theme.font.md }}>
          {status.afterTzeit
            ? t('omer.night', { night: status.night })
            : t('omer.lastNight', { night: status.night })}
        </Text>
        {restTonight ? (
          <Text testID="omer-rest-note" style={{ ...body, fontWeight: '600' }}>
            {t('omer.restNote')}
          </Text>
        ) : null}
        {!status.afterTzeit ? (
          <Text testID="omer-day-hint" style={muted}>
            {t('omer.dayHint', { night: status.night })}
          </Text>
        ) : null}
      </View>

      {restTonight ? null : (
        <>
          {showBlessing ? (
            <View testID="omer-blessing" style={box}>
              <Text style={heading}>{t('omer.blessingTitle')}</Text>
              <Text style={{ ...heDir, color: theme.colors.text, fontSize: theme.font.lg, lineHeight: theme.font.lg * 1.6 }}>
                {omerContent.blessing.he}
              </Text>
              <Text style={muted}>{omerContent.blessing.en}</Text>
            </View>
          ) : null}

          <View testID="omer-count" style={box}>
            <Text style={heading}>{t('omer.countTitle')}</Text>
            <Text
              testID="omer-count-he"
              style={{ ...heDir, color: theme.colors.text, fontSize: theme.font.xl, lineHeight: theme.font.xl * 1.6 }}
            >
              {hebrewCount}
            </Text>
            <Text testID="omer-count-en" style={{ ...body, textAlign: 'center' }}>
              {omerCountText(status.night, 'en')}
            </Text>
            <Text style={muted}>{t('omer.nusachNote')}</Text>
          </View>

          <View testID="omer-harachaman" style={box}>
            <Text style={heading}>{t('omer.haRachamanTitle')}</Text>
            <Text style={{ ...heDir, color: theme.colors.text, fontSize: theme.font.lg, lineHeight: theme.font.lg * 1.6 }}>
              {omerContent.haRachaman.he}
            </Text>
            <Text style={muted}>{omerContent.haRachaman.en}</Text>
          </View>

          {done ? (
            <Text testID="omer-counted-done" style={{ ...body, textAlign: 'center', color: theme.colors.success, fontWeight: '600' }}>
              {t('omer.countedDone')}
            </Text>
          ) : (
            <Button testID="omer-counted" primary label={t('omer.counted')} onPress={tick} />
          )}
        </>
      )}

      <View testID="omer-progress" style={box}>
        <Text style={heading}>{t('omer.progress', { done: nights.size })}</Text>
        {dots}
        <Text style={muted}>{t('omer.progressHint')}</Text>
      </View>

      {missed}
      {customs}
    </>,
  );
}
