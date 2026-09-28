import { useTranslation } from 'react-i18next';

import {
  countDay,
  entryDates,
  formatCivil,
  nightInfo,
  restOnDay,
  toHebrew,
  type Entry,
  type NightBoundary,
} from '../../lib/familyPurity';
import { formatTime } from '../../lib/time';
import { Line, Panel, useFamilyContext } from './parts';

function boundaryLabel(b: NightBoundary, t: (key: string, o?: Record<string, unknown>) => string): string {
  return b.kind === 'minutesAfterSunset'
    ? t('fp.boundary.minutes', { n: b.minutes })
    : t(b.kind === 'sunset' ? 'fp.boundary.sunset' : 'fp.boundary.tzeit');
}

/**
 * The lines of one entry: dates worked out from the user's own numbers, each tagged with where it came
 * from. Calendar facts only: no status and no advice.
 */
export function EntrySummary({ entry }: { entry: Entry }) {
  const { t } = useTranslation();
  const { lang, loc, rest, today } = useFamilyContext();
  const c = entry.customsSnapshot;
  const dates = entryDates(entry);
  const day = (d: string) => `${formatCivil(d, lang)} (${toHebrew(d, lang)})`;
  const n = countDay(entry.dayOne, today);
  const earliestRest = loc ? restOnDay(dates.earliestHefsek, loc, rest) : null;
  const night = loc && dates.mikvehNight ? nightInfo(dates.mikvehNight, loc, c.nightBoundary, rest) : null;
  const restLabel = night?.special
    ? t(`fp.home.restLabel.${night.special}`)
    : night?.restKind
      ? t(`fp.home.restLabel.${night.restKind}`)
      : null;
  const hefsekSunset = loc && entry.hefsek ? nightInfo(entry.hefsek, loc, c.nightBoundary, rest).sunset : null;

  return (
    <Panel testID="fp-summary">
      {n >= 1 ? <Line testID="fp-day-count">{t('fp.home.dayCount', { n })}</Line> : null}
      <Line>{t('fp.home.dayOne', { date: day(entry.dayOne) })}</Line>
      <Line testID="fp-earliest">
        {t('fp.home.earliest', { n: c.minNiddahDays, date: day(dates.earliestHefsek) })}
      </Line>
      <Line muted>{t('fp.home.fromNumbers')}</Line>
      {earliestRest ? <Line testID="fp-earliest-rest">{t('fp.home.restEarliest')}</Line> : null}
      {entry.hefsek ? <Line>{t('fp.home.hefsek', { date: day(entry.hefsek) })}</Line> : null}
      {hefsekSunset && loc ? (
        <Line muted testID="fp-hefsek-sunset">
          {c.hefsekMarginMinutes > 0
            ? t('fp.home.sunsetMargin', {
                time: formatTime(hefsekSunset, loc.timeZone, lang),
                n: c.hefsekMarginMinutes,
                margin: formatTime(new Date(hefsekSunset.getTime() - c.hefsekMarginMinutes * 60_000), loc.timeZone, lang),
              })
            : t('fp.home.sunsetToday', { time: formatTime(hefsekSunset, loc.timeZone, lang) })}
        </Line>
      ) : null}
      {dates.mikvehNight ? (
        <>
          <Line testID="fp-mikveh">
            {dates.mikvehSource === 'computed'
              ? t('fp.home.mikvehComputed', { n: c.cleanDays, date: day(dates.mikvehNight) })
              : t('fp.home.mikvehEntered', { date: day(dates.mikvehNight) })}
          </Line>
          <Line muted>{dates.mikvehSource === 'computed' ? t('fp.home.fromNumbers') : t('fp.home.youEntered')}</Line>
          {night?.from && loc ? (
            <Line muted testID="fp-night-from">
              {t('fp.home.nightFrom', {
                time: formatTime(night.from, loc.timeZone, lang),
                boundary: boundaryLabel(c.nightBoundary, t),
              })}
            </Line>
          ) : null}
          {restLabel ? (
            <Panel title={t('fp.home.restTitle')}>
              <Line testID="fp-rest-night">
                {night?.restKind ? `${restLabel}. ${t('fp.home.restNight')}` : t('fp.home.specialNight', { name: restLabel })}
              </Line>
            </Panel>
          ) : null}
        </>
      ) : null}
      {!loc ? <Line muted>{t('fp.home.noLocation')}</Line> : null}
    </Panel>
  );
}
