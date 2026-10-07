import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { Button, Field, Section, Segmented, type Option } from '../src/components/FormControls';
import { ZMAN_KEYS, type ZmanKey } from '../src/lib/calendar';
import { PRE_SHABBAT_OFFSET_MIN, type Reminder, type ReminderTime } from '../src/lib/notifications';
import { useNotificationPrefs } from '../src/state/notifications';
import { useSettings } from '../src/state/settings';
import { useTheme } from '../src/theme/ThemeProvider';

const WEEK = [0, 1, 2, 3, 4, 5, 6];
/** Holiday reminders follow the calendar, not the weekday, so they have no day picker. */
const HOLIDAY_KINDS: Reminder['kind'][] = ['holidayPrep', 'fastEve', 'fastDay', 'chanukah'];

function isHhmm(text: string): boolean {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  return !!m && Number(m[1]) <= 23 && Number(m[2]) <= 59;
}

function normHhmm(text: string): string {
  const [h, m] = text.trim().split(':');
  return `${h.padStart(2, '0')}:${m}`;
}

function parseMinutes(text: string): number | null {
  const trimmed = text.trim();
  return /^[-+]?\d{1,4}$/.test(trimmed) ? Number(trimmed) : null;
}

/** A text field that writes to the store only when its content is valid. */
function ValidatedField({
  label,
  testID,
  initial,
  error,
  parse,
  onValid,
}: {
  label: string;
  testID: string;
  initial: string;
  error: string;
  parse: (text: string) => boolean;
  onValid: (text: string) => void;
}) {
  const { theme } = useTheme();
  const [text, setText] = useState(initial);
  const valid = parse(text);
  return (
    <View style={{ gap: 4 }}>
      <Field
        label={label}
        testID={testID}
        value={text}
        keyboardType="numbers-and-punctuation"
        onChangeText={(next) => {
          setText(next);
          if (parse(next)) onValid(next);
        }}
      />
      {valid ? null : (
        <Text testID={`${testID}-error`} accessibilityRole="alert" style={{ color: theme.colors.danger }}>
          {error}
        </Text>
      )}
    </View>
  );
}

function DayPicker({ reminder }: { reminder: Reminder }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const setDays = useNotificationPrefs((s) => s.setDays);
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
        {t('reminders.days')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
        {WEEK.map((d) => {
          const on = reminder.days.includes(d);
          return (
            <Pressable
              key={d}
              testID={`${reminder.id}-day-${d}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={t(`reminders.dayLong.${d}`)}
              onPress={() =>
                setDays(reminder.id, on ? reminder.days.filter((x) => x !== d) : [...reminder.days, d])
              }
              style={{
                minWidth: 40,
                alignItems: 'center',
                paddingVertical: theme.spacing.xs,
                paddingHorizontal: theme.spacing.sm,
                borderRadius: theme.radius.pill,
                borderWidth: 1,
                borderColor: on ? theme.colors.primary : theme.colors.border,
                backgroundColor: on ? theme.colors.primary : theme.colors.surface,
              }}
            >
              <Text style={{ color: on ? theme.colors.primaryText : theme.colors.text }}>
                {t(`reminders.dayShort.${d}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function TimePicker({ reminder }: { reminder: Reminder }) {
  const { t } = useTranslation();
  const setTime = useNotificationPrefs((s) => s.setTime);
  const at = reminder.at;
  const preShabbat = reminder.kind === 'preShabbat';

  // Havdalah follows the end of Shabbat / Yom Tov: only how many minutes after it.
  if (reminder.kind === 'havdalah') {
    return (
      <ValidatedField
        key={`${reminder.id}-after`}
        label={t('reminders.afterHavdalah')}
        testID={`${reminder.id}-offset`}
        initial={String(at.type === 'zman' ? at.offsetMinutes : 0)}
        error={t('reminders.invalidMinutes')}
        parse={(text) => {
          const n = parseMinutes(text);
          return n !== null && n >= 0;
        }}
        onValid={(text) => setTime(reminder.id, { type: 'zman', zman: 'tzeit', offsetMinutes: parseMinutes(text) ?? 0 })}
      />
    );
  }

  const modes: Option<ReminderTime['type']>[] = [
    { value: 'clock', label: t('reminders.mode.clock') },
    {
      value: 'zman',
      label: preShabbat ? t('reminders.mode.candleLighting') : t('reminders.mode.zman'),
    },
  ];
  const zmanim: Option<ZmanKey>[] = ZMAN_KEYS.map((k) => ({
    value: k,
    label: t(`reminders.zmanim.${k}`),
  }));
  const switchMode = (type: ReminderTime['type']) => {
    if (type === at.type) return;
    setTime(
      reminder.id,
      type === 'clock'
        ? { type: 'clock', hhmm: preShabbat ? '14:00' : '08:00' }
        : { type: 'zman', zman: 'sunset', offsetMinutes: preShabbat ? PRE_SHABBAT_OFFSET_MIN : 0 },
    );
  };

  return (
    <>
      <Segmented testID={`${reminder.id}-mode`} options={modes} value={at.type} onChange={switchMode} />
      {at.type === 'clock' ? (
        <ValidatedField
          key={`${reminder.id}-clock`}
          label={t('reminders.clock')}
          testID={`${reminder.id}-clock`}
          initial={at.hhmm}
          error={t('reminders.invalidTime')}
          parse={isHhmm}
          onValid={(text) => setTime(reminder.id, { type: 'clock', hhmm: normHhmm(text) })}
        />
      ) : preShabbat ? (
        // Stored as a negative offset from candle lighting; shown as minutes before.
        <ValidatedField
          key={`${reminder.id}-before`}
          label={t('reminders.beforeCandleLighting')}
          testID={`${reminder.id}-offset`}
          initial={String(-at.offsetMinutes)}
          error={t('reminders.invalidMinutes')}
          parse={(text) => {
            const n = parseMinutes(text);
            return n !== null && n >= 0;
          }}
          onValid={(text) =>
            setTime(reminder.id, { ...at, offsetMinutes: -(parseMinutes(text) ?? 0) })
          }
        />
      ) : (
        <>
          <Segmented
            testID={`${reminder.id}-zman`}
            options={zmanim}
            value={at.zman}
            onChange={(zman) => setTime(reminder.id, { ...at, zman })}
          />
          <ValidatedField
            key={`${reminder.id}-offset`}
            label={t('reminders.offset')}
            testID={`${reminder.id}-offset`}
            initial={String(at.offsetMinutes)}
            error={t('reminders.invalidMinutes')}
            parse={(text) => parseMinutes(text) !== null}
            onValid={(text) =>
              setTime(reminder.id, { ...at, offsetMinutes: parseMinutes(text) ?? 0 })
            }
          />
        </>
      )}
    </>
  );
}

function ReminderRow({ reminder }: { reminder: Reminder }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const setEnabled = useNotificationPrefs((s) => s.setEnabled);
  const holiday = HOLIDAY_KINDS.includes(reminder.kind);
  const name =
    reminder.kind === 'omer'
      ? t('omer.reminderName')
      : holiday
        ? t(`holidayReminders.name.${reminder.kind}`)
        : t(`reminders.kind.${reminder.kind}`);
  return (
    <View
      style={{
        gap: theme.spacing.sm,
        padding: theme.spacing.md,
        marginBottom: theme.spacing.md,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: theme.colors.text, fontSize: theme.font.md, fontWeight: '600' }}>
          {name}
        </Text>
        <Switch
          testID={`${reminder.id}-enabled`}
          accessibilityLabel={name}
          value={reminder.enabled}
          onValueChange={(on) => setEnabled(reminder.id, on)}
        />
      </View>
      {reminder.enabled ? (
        <>
          {reminder.kind === 'preShabbat' || reminder.kind === 'havdalah' || reminder.kind === 'omer' || holiday ? (
            <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
              {reminder.kind === 'omer'
                ? t('omer.reminderHint')
                : holiday
                  ? t(`holidayReminders.hint.${reminder.kind}`)
                  : reminder.kind === 'havdalah'
                    ? t('reminders.havdalahHint')
                    : t('reminders.preShabbatHint')}
            </Text>
          ) : (
            <DayPicker reminder={reminder} />
          )}
          <TimePicker reminder={reminder} />
        </>
      ) : null}
    </View>
  );
}

function QuietHours() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const quiet = useNotificationPrefs((s) => s.prefs.quietHours);
  const setQuietHours = useNotificationPrefs((s) => s.setQuietHours);
  return (
    <Section title={t('reminders.quiet.label')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>
          {t('reminders.quiet.enable')}
        </Text>
        <Switch
          testID="quiet-enabled"
          accessibilityLabel={t('reminders.quiet.enable')}
          value={quiet !== null}
          onValueChange={(on) => setQuietHours(on ? { start: '22:00', end: '07:00' } : null)}
        />
      </View>
      {quiet ? (
        <>
          <ValidatedField
            label={t('reminders.quiet.start')}
            testID="quiet-start"
            initial={quiet.start}
            error={t('reminders.invalidTime')}
            parse={isHhmm}
            onValid={(text) => setQuietHours({ ...quiet, start: normHhmm(text) })}
          />
          <ValidatedField
            label={t('reminders.quiet.end')}
            testID="quiet-end"
            initial={quiet.end}
            error={t('reminders.invalidTime')}
            parse={isHhmm}
            onValid={(text) => setQuietHours({ ...quiet, end: normHhmm(text) })}
          />
        </>
      ) : null}
      <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
        {t('reminders.quiet.hint')}
      </Text>
    </Section>
  );
}

export default function RemindersScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const reminders = useNotificationPrefs((s) => s.prefs.reminders);
  const reset = useNotificationPrefs((s) => s.reset);
  const hasLocation = useSettings((s) => s.location !== null);
  // Remount the rows after a reset so their text fields pick up the default values.
  const [generation, setGeneration] = useState(0);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <Text
        testID="reminders-shabbat-note"
        style={{ color: theme.colors.text, fontSize: theme.font.md, marginBottom: theme.spacing.sm }}
      >
        {t('reminders.shabbatNote')}
      </Text>
      {hasLocation ? null : (
        <Text
          testID="reminders-no-location"
          style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, marginBottom: theme.spacing.sm }}
        >
          {t('reminders.noLocation')}
        </Text>
      )}
      <View key={generation}>
        {reminders.map((r) => (
          <ReminderRow key={r.id} reminder={r} />
        ))}
        <QuietHours />
      </View>
      <Button
        label={t('reminders.reset')}
        testID="reminders-reset"
        onPress={() => {
          reset();
          setGeneration((g) => g + 1);
        }}
      />
    </ScrollView>
  );
}
