import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { useSettings } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { Button } from '../FormControls';
import { LocationStep } from './LocationStep';
import { DoneStep, PartnerStep, RemindersStep, ShabbatStep, TraditionStep, WelcomeStep } from './Steps';

const STEPS = ['welcome', 'tradition', 'location', 'shabbat', 'reminders', 'partner', 'done'] as const;
type Step = (typeof STEPS)[number];
const QUESTION_COUNT = STEPS.length - 1;

/** First-run flow. Finishing sets `onboarded`, which lets the root layout show the tabs. */
export function OnboardingFlow() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const location = useSettings((s) => s.location);
  const setOnboarded = useSettings((s) => s.setOnboarded);
  const [index, setIndex] = useState(0);
  const [understood, setUnderstood] = useState(false);
  const step: Step = STEPS[index];

  const blocked = step === 'shabbat' && !understood;
  const nextLabel = step === 'location' && !location ? t('onboarding.skip') : t('onboarding.next');

  const body = (() => {
    switch (step) {
      case 'welcome':
        return <WelcomeStep />;
      case 'tradition':
        return <TraditionStep />;
      case 'location':
        return <LocationStep />;
      case 'shabbat':
        return <ShabbatStep understood={understood} onUnderstood={setUnderstood} />;
      case 'reminders':
        return <RemindersStep />;
      case 'partner':
        return <PartnerStep />;
      case 'done':
        return <DoneStep onStart={() => setOnboarded(true)} />;
    }
  })();

  return (
    <ScrollView
      testID={`onboarding-step-${step}`}
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.lg, paddingTop: theme.spacing.xl * 2, gap: theme.spacing.lg }}
      keyboardShouldPersistTaps="handled"
    >
      {step !== 'done' ? (
        <View style={{ gap: theme.spacing.xs }}>
          <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
            {t('onboarding.step', { n: index + 1, total: QUESTION_COUNT })}
          </Text>
          <View style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
            {STEPS.slice(0, QUESTION_COUNT).map((s, i) => (
              <View
                key={s}
                style={{
                  flex: 1,
                  height: 4,
                  borderRadius: theme.radius.pill,
                  backgroundColor: i <= index ? theme.colors.accent : theme.colors.border,
                }}
              />
            ))}
          </View>
        </View>
      ) : null}
      {body}
      {step !== 'done' ? (
        <View style={{ gap: theme.spacing.sm }}>
          <Button
            primary
            label={nextLabel}
            testID="onboarding-next"
            disabled={blocked}
            onPress={() => setIndex((i) => Math.min(i + 1, STEPS.length - 1))}
          />
          {index > 0 ? (
            <Button
              label={t('onboarding.back')}
              testID="onboarding-back"
              onPress={() => setIndex((i) => Math.max(i - 1, 0))}
            />
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}
