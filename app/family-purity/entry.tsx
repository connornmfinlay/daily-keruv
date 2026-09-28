import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Switch, Text, View } from 'react-native';

import { EntrySummary } from '../../src/components/family/EntrySummary';
import { DateField, Line, Panel, PrivateScreen, useFamilyContext } from '../../src/components/family/parts';
import { Button, Field, Segmented } from '../../src/components/FormControls';
import {
  classifyMoment,
  formatCivil,
  instantOn,
  resolveDayOne,
  toHebrew,
  type Entry,
} from '../../src/lib/familyPurity';
import { newEntryId, useFamilyPurity } from '../../src/state/familyPurity';
import { useTheme } from '../../src/theme/ThemeProvider';

/** Add or edit an entry: the dates the user's rabbi or yoetzet gave, plus the numbers that follow from them. */
export default function FamilyPurityEntry() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { lang, loc, today } = useFamilyContext();
  const customs = useFamilyPurity((s) => s.customs);
  const entries = useFamilyPurity((s) => s.entries);
  const saveEntry = useFamilyPurity((s) => s.saveEntry);
  const existing = id ? entries.find((e) => e.id === id) : undefined;

  const [dayDate, setDayDate] = useState<string | null>(existing?.dayOne ?? today);
  const [afterDark, setAfterDark] = useState(false);
  const [time, setTime] = useState('');
  const [choice, setChoice] = useState<string | null>(null);
  const [hefsek, setHefsek] = useState<string | null>(existing?.hefsek ?? null);
  const [mikveh, setMikveh] = useState<string | null>(existing?.mikveh ?? null);
  const [full, setFull] = useState(false);

  // A typed moment is converted with the user's own nightfall setting; twilight is never resolved here.
  const moment = useMemo(() => {
    if (!afterDark || !loc || !dayDate) return null;
    const instant = instantOn(dayDate, time, loc);
    return instant ? { instant, info: classifyMoment(instant, loc, customs.nightBoundary) } : null;
  }, [afterDark, loc, dayDate, time, customs.nightBoundary]);

  const waitingForTime = afterDark && moment === null;
  const dayOne = waitingForTime ? null : resolveDayOne({ date: dayDate, moment: moment?.info ?? null, choice });
  const canSave = dayOne !== null;

  const draft: Entry | null = dayOne
    ? {
        id: existing?.id ?? 'draft',
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        dayOne,
        ...(moment
          ? {
              dayOneMoment: {
                instant: moment.instant.toISOString(),
                classified: moment.info.kind,
                ...(choice !== null && choice === moment.info.choices[1] ? { userChoseNextDay: true } : {}),
              },
            }
          : {}),
        ...(hefsek ? { hefsek } : {}),
        ...(mikveh ? { mikveh } : {}),
        // Saving always takes the customs as they are now.
        customsSnapshot: customs,
      }
    : null;

  const save = () => {
    if (!draft) return;
    const saved = saveEntry({ ...draft, id: existing?.id ?? newEntryId(entries.map((e) => e.id)) });
    if (!saved) {
      setFull(true);
      return;
    }
    router.back();
  };

  const info = moment?.info;
  return (
    <PrivateScreen testID="fp-entry">
      <Stack.Screen options={{ title: existing ? t('fp.entry.editTitle') : t('fp.entry.addTitle') }} />
      <DateField
        testID="fp-day-one"
        label={t('fp.entry.dayOne')}
        help={t('fp.entry.dayOneHelp')}
        value={dayDate}
        onChange={setDayDate}
        fallbackStart={today}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <Switch testID="fp-after-dark" value={afterDark} onValueChange={setAfterDark} accessibilityLabel={t('fp.entry.afterDark')} />
        <Text style={{ flex: 1, color: theme.colors.text, fontSize: theme.font.md }}>{t('fp.entry.afterDark')}</Text>
      </View>
      {afterDark ? (
        <Panel>
          {!loc ? <Line muted>{t('fp.home.noLocation')}</Line> : null}
          <Field label={t('fp.entry.time')} testID="fp-time" value={time} onChangeText={setTime} keyboardType="numbers-and-punctuation" />
          {info && info.kind !== 'twilight' && info.hebrewDayDate ? (
            <Line testID="fp-converted">
              {t(info.kind === 'night' ? 'fp.entry.convertedNight' : 'fp.entry.convertedDay', {
                date: `${formatCivil(info.hebrewDayDate, lang)} (${toHebrew(info.hebrewDayDate, lang)})`,
              })}
            </Line>
          ) : null}
          {info?.kind === 'twilight' ? (
            <>
              <Line testID="fp-twilight">{t('fp.entry.twilight')}</Line>
              <Line>{t('fp.entry.chooseDay')}</Line>
              <Segmented
                testID="fp-choice"
                options={info.choices.map((d) => ({ value: d, label: formatCivil(d, lang) }))}
                value={choice ?? ''}
                onChange={setChoice}
              />
            </>
          ) : null}
        </Panel>
      ) : null}
      <DateField
        testID="fp-hefsek"
        label={t('fp.entry.hefsek')}
        help={t('fp.entry.hefsekHelp')}
        value={hefsek}
        onChange={setHefsek}
        optional
        fallbackStart={draft ? draft.dayOne : today}
      />
      <DateField
        testID="fp-mikveh"
        label={t('fp.entry.mikveh')}
        help={t('fp.entry.mikvehHelp')}
        value={mikveh}
        onChange={setMikveh}
        optional
        fallbackStart={hefsek ?? today}
      />
      {draft ? (
        <>
          <Text style={{ color: theme.colors.accent, fontSize: theme.font.sm, fontWeight: '700' }}>{t('fp.entry.preview')}</Text>
          <EntrySummary entry={draft} />
        </>
      ) : afterDark && info?.kind === 'twilight' ? (
        <Line muted testID="fp-need-choice">
          {t('fp.entry.needChoice')}
        </Line>
      ) : null}
      {full ? <Line testID="fp-full">{t('fp.entry.full')}</Line> : null}
      <Button testID="fp-save" label={t('fp.entry.save')} primary disabled={!canSave} onPress={save} />
      <Button testID="fp-cancel" label={t('fp.entry.cancel')} onPress={() => router.back()} />
    </PrivateScreen>
  );
}
