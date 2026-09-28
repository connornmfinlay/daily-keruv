import { HDate } from '@hebcal/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, Switch, Text, View } from 'react-native';

import { Button, Field, Section, Segmented, type Option } from '../src/components/FormControls';
import {
  hebrewFromCivil,
  isValidHebrewDate,
  monthsOfYear,
  nextOccurrence,
  parseIso,
  PERSONAL_KINDS,
  type HebrewDateParts,
  type PersonalDate,
  type PersonalKind,
} from '../src/lib/personalDates';
import { civilDay } from '../src/lib/time';
import { useSettings } from '../src/state/settings';
import { usePersonalDates } from '../src/state/personalDates';
import { useTheme } from '../src/theme/ThemeProvider';

type DateMode = 'civil' | 'hebrew';

type Draft = {
  id: string | null;
  name: string;
  kind: PersonalKind;
  mode: DateMode;
  year: string;
  month: string;
  day: string;
  afterNightfall: boolean;
};

const two = (n: number) => String(n).padStart(2, '0');

function blankDraft(): Draft {
  return { id: null, name: '', kind: 'yahrzeit', mode: 'civil', year: '', month: '', day: '', afterNightfall: false };
}

function draftFrom(e: PersonalDate): Draft {
  const civil = e.civil ? parseIso(e.civil) : null;
  if (civil) {
    return {
      id: e.id,
      name: e.name,
      kind: e.kind,
      mode: 'civil',
      year: String(civil.y),
      month: String(civil.m),
      day: String(civil.d),
      afterNightfall: e.afterNightfall ?? false,
    };
  }
  return {
    id: e.id,
    name: e.name,
    kind: e.kind,
    mode: 'hebrew',
    year: String(e.hebrew.year),
    month: String(e.hebrew.month),
    day: String(e.hebrew.day),
    afterNightfall: false,
  };
}

/** The saved form of a draft, or null when the date is missing or does not exist. */
function resolveDraft(d: Draft): { hebrew: HebrewDateParts; civil?: string; afterNightfall?: boolean } | null {
  const y = Number(d.year);
  const m = Number(d.month);
  const day = Number(d.day);
  if (!d.year || !d.month || !d.day) return null;
  if (d.mode === 'civil') {
    const iso = `${String(y).padStart(4, '0')}-${two(m)}-${two(day)}`;
    const hebrew = hebrewFromCivil(iso, d.afterNightfall);
    return hebrew ? { hebrew, civil: iso, afterNightfall: d.afterNightfall } : null;
  }
  const hebrew = { year: y, month: m, day };
  return isValidHebrewDate(hebrew) ? { hebrew } : null;
}

function formatCivil(day: { y: number; m: number; d: number }, lang: 'en' | 'he'): string {
  return new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(day.y, day.m - 1, day.d, 12));
}

export default function DatesScreen() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const tradition = useSettings((s) => s.tradition);
  const { entries, add, update, remove, clear } = usePersonalDates();
  const remindersEnabled = usePersonalDates((s) => s.remindersEnabled);
  const generic = usePersonalDates((s) => s.genericNotifications);
  const setRemindersEnabled = usePersonalDates((s) => s.setRemindersEnabled);
  const setGeneric = usePersonalDates((s) => s.setGenericNotifications);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const muted = { color: colors.textMuted, fontSize: theme.font.sm, ...dir };
  const text = { color: colors.text, fontSize: theme.font.md, ...dir };

  const [ty, tm, td] = civilDay(new Date(), timeZone).split('-').map(Number);
  const today = { y: ty, m: tm, d: td };

  const kinds: Option<PersonalKind>[] = PERSONAL_KINDS.map((k) => ({ value: k, label: t(`personalDates.kind.${k}`) }));
  const modes: Option<DateMode>[] = [
    { value: 'civil', label: t('personalDates.mode.civil') },
    { value: 'hebrew', label: t('personalDates.mode.hebrew') },
  ];

  const hebrewYear = draft && draft.mode === 'hebrew' && Number(draft.year) > 0 ? Number(draft.year) : new HDate().getFullYear();
  const monthOptions: Option<string>[] = monthsOfYear(hebrewYear).map((m) => ({
    value: String(m.month),
    label: he ? m.he : m.en,
  }));
  const preview = draft ? resolveDraft(draft) : null;
  const previewText =
    preview && draft?.mode === 'civil'
      ? new HDate(preview.hebrew.day, preview.hebrew.month, preview.hebrew.year)
      : null;

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim()) return setError(t('personalDates.nameRequired'));
    const resolved = resolveDraft(draft);
    if (!resolved) return setError(t('personalDates.invalid'));
    const entry = { name: draft.name, kind: draft.kind, ...resolved };
    if (draft.id) update(draft.id, entry);
    else add(entry);
    setDraft(null);
    setError(null);
  };

  const confirmDelete = (id: string) =>
    Alert.alert(t('personalDates.deleteTitle'), t('personalDates.deleteBody'), [
      { text: t('personalDates.cancel'), style: 'cancel' },
      { text: t('personalDates.delete'), style: 'destructive', onPress: () => remove(id) },
    ]);

  const link = (label: string, testID: string, onPress: () => void, color = colors.primary) => (
    <Text
      key={testID}
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={{ color, fontSize: theme.font.sm, fontWeight: '600', paddingVertical: theme.spacing.xs }}
    >
      {label}
    </Text>
  );

  const row = (label: string, testID: string, value: boolean, onValueChange: (v: boolean) => void) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md }}>
      <Text style={[{ flex: 1 }, text]}>{label}</Text>
      <Switch testID={testID} accessibilityLabel={label} value={value} onValueChange={onValueChange} />
    </View>
  );

  const card = {
    gap: theme.spacing.xs,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  } as const;

  return (
    <ScrollView
      testID="dates-screen"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={muted}>{t('personalDates.privacy')}</Text>

      {entries.length === 0 && !draft ? (
        <Text testID="dates-empty" style={text}>
          {t('personalDates.empty')}
        </Text>
      ) : null}

      {entries.map((e) => {
        const next = nextOccurrence(e, today);
        return (
          <View key={e.id} testID={`dates-entry-${e.id}`} style={card}>
            <Text style={muted}>{t(`personalDates.kind.${e.kind}`)}</Text>
            <Text style={[text, { fontWeight: '700' }]}>{e.name}</Text>
            {next ? (
              <>
                <Text testID={`dates-next-${e.id}`} style={text}>
                  {t('personalDates.next', { date: `${formatCivil(next.day, lang)} · ${next.hebrew[lang]}` })}
                </Text>
                {e.kind === 'yahrzeit' ? <Text style={muted}>{t('personalDates.nextYahrzeitBegins')}</Text> : null}
              </>
            ) : (
              <Text style={muted}>{t('personalDates.nextNone')}</Text>
            )}
            <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
              {link(t('personalDates.edit'), `dates-edit-${e.id}`, () => {
                setDraft(draftFrom(e));
                setError(null);
              })}
              {link(t('personalDates.delete'), `dates-delete-${e.id}`, () => confirmDelete(e.id), colors.danger)}
            </View>
          </View>
        );
      })}

      {draft ? (
        <View testID="dates-form" style={[card, { gap: theme.spacing.sm }]}>
          <Field
            label={t('personalDates.name')}
            testID="dates-name"
            value={draft.name}
            onChangeText={(name) => setDraft({ ...draft, name })}
          />
          <Text style={muted}>{t('personalDates.kindLabel')}</Text>
          <Segmented testID="dates-kind" options={kinds} value={draft.kind} onChange={(kind) => setDraft({ ...draft, kind })} />
          <Segmented
            testID="dates-mode"
            options={modes}
            value={draft.mode}
            onChange={(mode) => setDraft({ ...draft, mode, year: '', month: '', day: '' })}
          />
          {draft.mode === 'civil' ? (
            <>
              <Text style={muted}>{t('personalDates.civilHint')}</Text>
              <Field label={t('personalDates.year')} testID="dates-year" value={draft.year} keyboardType="numbers-and-punctuation" onChangeText={(year) => setDraft({ ...draft, year })} />
              <Field label={t('personalDates.month')} testID="dates-month" value={draft.month} keyboardType="numbers-and-punctuation" onChangeText={(month) => setDraft({ ...draft, month })} />
              <Field label={t('personalDates.day')} testID="dates-day" value={draft.day} keyboardType="numbers-and-punctuation" onChangeText={(day) => setDraft({ ...draft, day })} />
              {row(t('personalDates.afterNightfall'), 'dates-nightfall', draft.afterNightfall, (afterNightfall) =>
                setDraft({ ...draft, afterNightfall }),
              )}
              <Text style={muted}>{t('personalDates.afterNightfallHint')}</Text>
              {previewText ? (
                <Text testID="dates-preview" style={text}>
                  {t('personalDates.hebrewDate', {
                    date: he ? previewText.renderGematriya(true) : `${previewText.getDate()} ${previewText.getMonthName()} ${previewText.getFullYear()}`,
                  })}
                </Text>
              ) : null}
            </>
          ) : (
            <>
              <Field label={t('personalDates.year')} testID="dates-year" value={draft.year} keyboardType="numbers-and-punctuation" onChangeText={(year) => setDraft({ ...draft, year })} />
              <Text style={muted}>{t('personalDates.month')}</Text>
              <Segmented testID="dates-hmonth" options={monthOptions} value={draft.month} onChange={(month) => setDraft({ ...draft, month })} />
              <Field label={t('personalDates.day')} testID="dates-day" value={draft.day} keyboardType="numbers-and-punctuation" onChangeText={(day) => setDraft({ ...draft, day })} />
            </>
          )}
          {error ? (
            <Text testID="dates-error" style={[text, { color: colors.danger }]}>
              {error}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            {link(t('personalDates.save'), 'dates-save', save)}
            {link(t('personalDates.cancel'), 'dates-cancel', () => {
              setDraft(null);
              setError(null);
            }, colors.textMuted)}
          </View>
        </View>
      ) : (
        <Button
          testID="dates-add"
          label={t('personalDates.add')}
          primary
          onPress={() => {
            setDraft(blankDraft());
            setError(null);
          }}
        />
      )}

      <Section title={t('personalDates.reminders.label')}>
        {row(t('personalDates.reminders.enabled'), 'dates-reminders', remindersEnabled, setRemindersEnabled)}
        {row(t('personalDates.reminders.hideNames'), 'dates-generic', generic, setGeneric)}
        <Text style={muted}>{t('personalDates.reminders.hideNamesHint')}</Text>
      </Section>

      <View testID="dates-info" style={card}>
        <Text accessibilityRole="header" style={[text, { color: colors.accent, fontWeight: '700' }]}>
          {t('personalDates.info.title')}
        </Text>
        <Text style={text}>{t('personalDates.info.intro')}</Text>
        {(['candle', 'learn', 'tzedakah', 'kaddish'] as const).map((k) => (
          <Text key={k} style={text}>
            {'• '}
            {t(`personalDates.info.${k}`)}
          </Text>
        ))}
        <Text testID="dates-info-tradition" style={text}>
          {t(`personalDates.info.${tradition}`)}
        </Text>
        <Text style={muted}>{t('personalDates.info.edge')}</Text>
        <Text style={muted}>{t('personalDates.info.rabbi')}</Text>
      </View>

      {entries.length > 0 ? (
        <Button
          testID="dates-wipe"
          label={t('personalDates.wipe')}
          onPress={() =>
            Alert.alert(t('personalDates.wipeTitle'), t('personalDates.wipeBody'), [
              { text: t('personalDates.cancel'), style: 'cancel' },
              { text: t('personalDates.wipeConfirm'), style: 'destructive', onPress: clear },
            ])
          }
        />
      ) : null}
    </ScrollView>
  );
}
