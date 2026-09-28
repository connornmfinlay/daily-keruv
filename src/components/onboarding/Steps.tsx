import { useTranslation } from 'react-i18next';
import { Pressable, Switch, Text, View } from 'react-native';

import { setLanguage, type Language } from '../../i18n';
import { useNotificationPrefs } from '../../state/notifications';
import { useSettings, type Tradition } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { Button, Segmented, type Option } from '../FormControls';
import { CelebrationBurst } from '../kavanah/CelebrationBurst';
import { Logo } from '../Logo';
import { PartnerPanel } from '../PartnerPanel';
import { StepHeader } from './StepHeader';

function useMuted() {
  const { theme } = useTheme();
  return { color: theme.colors.textMuted, fontSize: theme.font.sm, lineHeight: 20 };
}

export function WelcomeStep() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const language = useSettings((s) => s.language);
  const muted = useMuted();
  const languages: Option<Language>[] = [
    { value: 'en', label: t('settings.language.en') },
    { value: 'he', label: t('settings.language.he') },
  ];
  return (
    <View style={{ gap: theme.spacing.md }}>
      <View style={{ alignItems: 'center', gap: theme.spacing.sm }}>
        <Logo size={120} variant="full" />
        <Text style={{ color: theme.colors.accent, fontSize: theme.font.md, fontWeight: '600' }}>
          {t('onboarding.welcome.tagline')}
        </Text>
      </View>
      <StepHeader title={t('onboarding.welcome.title')} body={t('onboarding.welcome.body')} />
      <Text style={{ color: theme.colors.text, fontSize: theme.font.md, fontWeight: '600' }}>
        {t('onboarding.welcome.language')}
      </Text>
      <Segmented
        testID="onboarding-language"
        options={languages}
        value={language}
        onChange={(lang) => void setLanguage(lang)}
      />
      <Text style={muted}>{t('settings.language.restartHint')}</Text>
    </View>
  );
}

export function TraditionStep() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const tradition = useSettings((s) => s.tradition);
  const setTradition = useSettings((s) => s.setTradition);
  const muted = useMuted();
  const choices: Tradition[] = ['ashkenazi', 'sephardi'];
  return (
    <View style={{ gap: theme.spacing.md }} accessibilityRole="radiogroup">
      <StepHeader title={t('onboarding.tradition.title')} body={t('onboarding.tradition.body')} />
      {choices.map((value) => {
        const selected = value === tradition;
        return (
          <Pressable
            key={value}
            testID={`onboarding-tradition-${value}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => setTradition(value)}
            style={{
              gap: theme.spacing.xs,
              padding: theme.spacing.md,
              borderRadius: theme.radius.md,
              borderWidth: selected ? 2 : 1,
              borderColor: selected ? theme.colors.primary : theme.colors.border,
              backgroundColor: theme.colors.surface,
            }}
          >
            <Text style={{ color: theme.colors.text, fontSize: theme.font.lg, fontWeight: '600' }}>
              {t(`settings.tradition.${value}`)}
            </Text>
            <Text style={muted}>{t(`onboarding.tradition.${value}`)}</Text>
          </Pressable>
        );
      })}
      <Text style={muted}>{t('onboarding.tradition.unsure')}</Text>
    </View>
  );
}

export function ShabbatStep({
  understood,
  onUnderstood,
}: {
  understood: boolean;
  onUnderstood: (value: boolean) => void;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const para = { color: theme.colors.text, fontSize: theme.font.md, lineHeight: 22 };
  return (
    <View style={{ gap: theme.spacing.md }}>
      <StepHeader title={t('onboarding.shabbat.title')} body={t('onboarding.shabbat.body')} />
      <View
        style={{
          gap: theme.spacing.sm,
          padding: theme.spacing.md,
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.accent,
        }}
      >
        <Text style={{ ...para, fontWeight: '600' }}>{t('onboarding.shabbat.rule')}</Text>
        <Text style={para}>{t('onboarding.shabbat.counter')}</Text>
        <Text style={para}>{t('onboarding.shabbat.quiet')}</Text>
      </View>
      <Pressable
        testID="onboarding-shabbat-understand"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: understood }}
        accessibilityLabel={t('onboarding.shabbat.understand')}
        onPress={() => onUnderstood(!understood)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
      >
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: theme.radius.sm,
            borderWidth: 2,
            borderColor: theme.colors.primary,
            backgroundColor: understood ? theme.colors.primary : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {understood ? <Text style={{ color: theme.colors.primaryText, fontWeight: '700' }}>✓</Text> : null}
        </View>
        <Text style={{ color: theme.colors.text, fontSize: theme.font.md, fontWeight: '600' }}>
          {t('onboarding.shabbat.understand')}
        </Text>
      </Pressable>
    </View>
  );
}

/** The reminders offered as quick toggles; details live on the Reminders screen. */
export const ONBOARDING_REMINDERS = ['shacharit', 'mincha', 'maariv', 'dailyLearning'] as const;

export function RemindersStep() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const reminders = useNotificationPrefs((s) => s.prefs.reminders);
  const setEnabled = useNotificationPrefs((s) => s.setEnabled);
  const shown = reminders.filter((r) => (ONBOARDING_REMINDERS as readonly string[]).includes(r.id));
  return (
    <View style={{ gap: theme.spacing.md }}>
      <StepHeader title={t('onboarding.reminders.title')} body={t('onboarding.reminders.body')} />
      {shown.map((r) => {
        const name = t(`reminders.kind.${r.kind}`);
        return (
          <View
            key={r.id}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>{name}</Text>
            <Switch
              testID={`onboarding-reminder-${r.id}`}
              accessibilityLabel={name}
              value={r.enabled}
              onValueChange={(on) => setEnabled(r.id, on)}
            />
          </View>
        );
      })}
    </View>
  );
}

export function PartnerStep() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={{ gap: theme.spacing.md }}>
      <StepHeader title={t('onboarding.partner.title')} body={t('onboarding.partner.body')} />
      <PartnerPanel />
      <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>{t('onboarding.partner.later')}</Text>
    </View>
  );
}

export function DoneStep({ onStart }: { onStart: () => void }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={{ gap: theme.spacing.md, alignItems: 'stretch' }}>
      <View style={{ alignItems: 'center', justifyContent: 'center', height: 240 }}>
        <Logo size={110} />
        <View style={{ position: 'absolute' }}>
          <CelebrationBurst size={240} />
        </View>
      </View>
      <StepHeader title={t('onboarding.done.title')} body={t('onboarding.done.body')} />
      <Button primary label={t('onboarding.done.start')} testID="onboarding-start" onPress={onStart} />
    </View>
  );
}
