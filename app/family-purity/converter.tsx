import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Switch, Text, View } from 'react-native';

import { DateField, Line, NumberStepper, Panel, PrivateScreen, useFamilyContext } from '../../src/components/family/parts';
import { Field, Segmented } from '../../src/components/FormControls';
import type { Lang, Loc } from '../../src/lib/calendar';
import {
  addDays,
  classifyMoment,
  formatCivil,
  fromHebrew,
  hebrewParts,
  instantOn,
  toHebrew,
} from '../../src/lib/familyPurity';
import { monthsOfYear } from '../../src/lib/personalDates';
import { useFamilyPurity } from '../../src/state/familyPurity';
import { useTheme } from '../../src/theme/ThemeProvider';

type Mode = 'civil' | 'hebrew';

/**
 * Converts one date the user picks, either way. Nothing is stored and nothing else is shown: no counts,
 * reminders or rulings. When a time is typed between sunset and nightfall the app shows both dates and
 * never picks one.
 */
export default function FamilyPurityConverter() {
  const { t } = useTranslation();
  const { lang, loc, today } = useFamilyContext();
  const [mode, setMode] = useState<Mode>('civil');
  return (
    <PrivateScreen testID="fp-converter">
      <Line muted>{t('fp.converter.intro')}</Line>
      <Segmented
        testID="fp-conv-mode"
        options={[
          { value: 'civil', label: t('fp.converter.modeCivil') },
          { value: 'hebrew', label: t('fp.converter.modeHebrew') },
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'civil' ? <CivilToHebrew lang={lang} loc={loc} today={today} /> : <HebrewToCivil lang={lang} today={today} />}
    </PrivateScreen>
  );
}

function CivilToHebrew({ lang, loc, today }: { lang: Lang; loc: Loc | null; today: string }) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const nightBoundary = useFamilyPurity((s) => s.customs.nightBoundary);
  const [date, setDate] = useState<string | null>(today);
  const [afterDark, setAfterDark] = useState(false);
  const [time, setTime] = useState('');

  const info = useMemo(() => {
    if (!afterDark || !loc || !date) return null;
    const instant = instantOn(date, time, loc);
    return instant ? classifyMoment(instant, loc, nightBoundary) : null;
  }, [afterDark, loc, date, time, nightBoundary]);

  const both = (d: string) => ({ civil: formatCivil(d, lang), hebrew: toHebrew(d, lang) });

  return (
    <>
      <DateField testID="fp-conv-civil" label={t('fp.converter.civilDate')} value={date} onChange={setDate} fallbackStart={today} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <Switch testID="fp-conv-after-dark" value={afterDark} onValueChange={setAfterDark} accessibilityLabel={t('fp.converter.afterDark')} />
        <Text style={{ flex: 1, color: theme.colors.text, fontSize: theme.font.md }}>{t('fp.converter.afterDark')}</Text>
      </View>
      {afterDark ? (
        <Panel>
          {!loc ? (
            <Line muted testID="fp-conv-no-location">
              {t('fp.converter.noLocation')}
            </Line>
          ) : null}
          <Field label={t('fp.entry.time')} testID="fp-conv-time" value={time} onChangeText={setTime} keyboardType="numbers-and-punctuation" />
        </Panel>
      ) : null}
      {date ? (
        <Panel>
          {info?.kind === 'twilight' ? (
            <>
              <Line testID="fp-conv-twilight">{t('fp.converter.twilight')}</Line>
              {info.choices.map((d) => (
                <Line key={d} testID={`fp-conv-option-${d}`}>
                  {t('fp.converter.twilightOption', both(d))}
                </Line>
              ))}
            </>
          ) : info?.hebrewDayDate ? (
            <Line testID="fp-conv-result">
              {t(info.kind === 'night' ? 'fp.converter.resultNight' : 'fp.converter.resultDay', {
                civil: formatCivil(date, lang),
                hebrew: toHebrew(info.hebrewDayDate, lang),
              })}
            </Line>
          ) : (
            <Line testID="fp-conv-result">{t('fp.converter.result', both(date))}</Line>
          )}
          <Line muted>{t('fp.converter.startsEvening', { civil: formatCivil(addDays(date, -1), lang) })}</Line>
        </Panel>
      ) : null}
    </>
  );
}

function HebrewToCivil({ lang, today }: { lang: Lang; today: string }) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const start = useMemo(() => hebrewParts(today), [today]);
  const [year, setYear] = useState(String(start.year));
  const [month, setMonth] = useState(String(start.month));
  const [day, setDay] = useState(start.day);

  const yearNum = /^\d{4}$/.test(year.trim()) ? Number(year.trim()) : null;
  const months = useMemo(() => (yearNum ? monthsOfYear(yearNum) : []), [yearNum]);
  const civil = yearNum && months.some((m) => String(m.month) === month) ? fromHebrew(yearNum, Number(month), day) : null;

  return (
    <>
      <Field label={t('fp.converter.year')} testID="fp-conv-year" value={year} onChangeText={setYear} keyboardType="numbers-and-punctuation" />
      <Text style={{ color: theme.colors.text, fontSize: theme.font.md, fontWeight: '600' }}>{t('fp.converter.month')}</Text>
      <Segmented
        testID="fp-conv-month"
        options={months.map((m) => ({ value: String(m.month), label: lang === 'he' ? m.he : m.en }))}
        value={month}
        onChange={setMonth}
      />
      <NumberStepper testID="fp-conv-day" label={t('fp.converter.day')} value={day} min={1} max={30} onChange={setDay} />
      <Panel>
        {civil ? (
          <>
            <Line testID="fp-conv-result">
              {t('fp.converter.hebrewResult', { hebrew: toHebrew(civil, lang), civil: formatCivil(civil, lang) })}
            </Line>
            <Line muted>{t('fp.converter.startsEvening', { civil: formatCivil(addDays(civil, -1), lang) })}</Line>
          </>
        ) : (
          <Line testID="fp-conv-invalid">{t('fp.converter.invalid')}</Line>
        )}
      </Panel>
    </>
  );
}
