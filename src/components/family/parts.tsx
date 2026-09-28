import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import type { Loc } from '../../lib/calendar';
import { addDays, formatCivil, isIsoDate, toHebrew } from '../../lib/familyPurity';
import type { RestOpts } from '../../lib/shabbat';
import { civilDay } from '../../lib/time';
import { useFamilyPurity } from '../../state/familyPurity';
import { useSettings } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { Field } from '../FormControls';

// Small building blocks shared by the private family purity screens. Quiet by design:
// no animation, no haptics, no sounds.

/** Every helper screen: content, then the "dates only, ask your rabbi" line. */
export function PrivateScreen({ children, testID }: { children: ReactNode; testID?: string }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <ScrollView
      testID={testID}
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
      <Text
        testID="fp-disclaimer"
        style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, textAlign: 'center', marginTop: theme.spacing.md }}
      >
        {t('fp.disclaimer')}
      </Text>
    </ScrollView>
  );
}

export function Panel({ title, children, testID }: { title?: string; children: ReactNode; testID?: string }) {
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      style={{
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.md,
        padding: theme.spacing.md,
        gap: theme.spacing.sm,
      }}
    >
      {title ? (
        <Text accessibilityRole="header" style={{ color: theme.colors.accent, fontSize: theme.font.sm, fontWeight: '700' }}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function Line({ children, muted, testID }: { children: ReactNode; muted?: boolean; testID?: string }) {
  const { theme } = useTheme();
  return (
    <Text
      testID={testID}
      style={{ color: muted ? theme.colors.textMuted : theme.colors.text, fontSize: muted ? theme.font.sm : theme.font.md }}
    >
      {children}
    </Text>
  );
}

/** A number with minus and plus buttons. */
export function NumberStepper({
  testID,
  label,
  help,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  testID: string;
  label: string;
  help?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (n: number) => void;
}) {
  const { theme } = useTheme();
  const btn = {
    width: 44,
    height: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  };
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
        <Pressable
          testID={`${testID}-minus`}
          accessibilityRole="button"
          accessibilityLabel="-"
          disabled={value <= min}
          onPress={() => onChange(Math.max(min, value - step))}
          style={[btn, { opacity: value <= min ? 0.4 : 1 }]}
        >
          <Text style={{ color: theme.colors.text, fontSize: theme.font.lg }}>-</Text>
        </Pressable>
        <Text testID={`${testID}-value`} style={{ color: theme.colors.text, fontSize: theme.font.lg, minWidth: 32, textAlign: 'center' }}>
          {value}
        </Text>
        <Pressable
          testID={`${testID}-plus`}
          accessibilityRole="button"
          accessibilityLabel="+"
          disabled={value >= max}
          onPress={() => onChange(Math.min(max, value + step))}
          style={[btn, { opacity: value >= max ? 0.4 : 1 }]}
        >
          <Text style={{ color: theme.colors.text, fontSize: theme.font.lg }}>+</Text>
        </Pressable>
      </View>
      {help ? <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>{help}</Text> : null}
    </View>
  );
}

/**
 * A civil date entry: a typed 'YYYY-MM-DD' field with day and week steppers, showing the date in
 * words and its Hebrew date. `onChange` gets a valid ISO date, or null when the field is empty or invalid.
 */
export function DateField({
  testID,
  label,
  help,
  value,
  onChange,
  optional,
  fallbackStart,
}: {
  testID: string;
  label: string;
  help?: string;
  value: string | null;
  onChange: (date: string | null) => void;
  optional?: boolean;
  /** Where the steppers start when the field is empty. */
  fallbackStart: string;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const step = (n: number) => stepTo(addDays(value ?? fallbackStart, n));
  // The typed text is kept locally, so a half-typed date is not wiped while the value is null.
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? value ?? '';
  const stepTo = (date: string | null) => {
    setTyped(null);
    onChange(date);
  };
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={{ color: theme.colors.text, fontSize: theme.font.md, fontWeight: '600' }}>{label}</Text>
      {help ? <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>{help}</Text> : null}
      <Field
        label={t('fp.entry.dateInput')}
        testID={`${testID}-input`}
        value={text}
        onChangeText={(next) => {
          setTyped(next);
          const trimmed = next.trim();
          onChange(isIsoDate(trimmed) ? trimmed : null);
        }}
        keyboardType="numbers-and-punctuation"
      />
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm, flexWrap: 'wrap' }}>
        <Stepper testID={`${testID}-prev-week`} label="-7" a11y={t('fp.date.prevWeek')} onPress={() => step(-7)} />
        <Stepper testID={`${testID}-prev-day`} label="-1" a11y={t('fp.date.prevDay')} onPress={() => step(-1)} />
        <Stepper testID={`${testID}-next-day`} label="+1" a11y={t('fp.date.nextDay')} onPress={() => step(1)} />
        <Stepper testID={`${testID}-next-week`} label="+7" a11y={t('fp.date.nextWeek')} onPress={() => step(7)} />
        {optional && value ? (
          <Stepper testID={`${testID}-clear`} label={t('fp.entry.clear')} a11y={t('fp.entry.clear')} onPress={() => stepTo(null)} />
        ) : null}
      </View>
      {text.trim() !== '' && value === null ? (
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>{t('fp.entry.invalid')}</Text>
      ) : null}
      {value ? (
        <Text testID={`${testID}-words`} style={{ color: theme.colors.text, fontSize: theme.font.md }}>
          {formatCivil(value, lang)}
        </Text>
      ) : null}
      {value ? (
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
          {t('fp.entry.hebrew', { date: toHebrew(value, lang) })}
        </Text>
      ) : null}
    </View>
  );
}

function Stepper({ testID, label, a11y, onPress }: { testID: string; label: string; a11y: string; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      style={{
        minWidth: 44,
        height: 40,
        paddingHorizontal: theme.spacing.sm,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
      }}
    >
      <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>{label}</Text>
    </Pressable>
  );
}

/** The user's language, saved location (or null), Shabbat window settings and today's civil date. */
export function useFamilyContext() {
  const lang = useSettings((s) => s.language);
  const location = useSettings((s) => s.location);
  const candleLightingMinutes = useSettings((s) => s.candleLightingMinutes);
  const havdalahMinutes = useSettings((s) => s.havdalahMinutes);
  const loc: Loc | null = location;
  const rest: RestOpts = { candleLightingMinutes, havdalahMinutes };
  const [now] = useState(() => new Date());
  return { lang, loc, rest, today: civilDay(now, loc?.timeZone), now };
}

/** One tap, then one confirmation. Removes every stored family purity key. */
export function confirmDeleteAll(t: (key: string) => string, onDone?: () => void) {
  Alert.alert(t('fp.deleteAll.title'), t('fp.deleteAll.body'), [
    { text: t('fp.deleteAll.cancel'), style: 'cancel' },
    {
      text: t('fp.deleteAll.confirm'),
      style: 'destructive',
      onPress: () => {
        void useFamilyPurity.getState().deleteAll().then(onDone);
      },
    },
  ]);
}
