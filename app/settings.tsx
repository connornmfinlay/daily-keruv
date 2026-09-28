import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, Text } from 'react-native';

import { Button, Section, Segmented, SettingsLink, type Option } from '../src/components/FormControls';
import { LocationForm } from '../src/components/LocationForm';
import { setLanguage, type Language } from '../src/i18n';
import type { BearingMode } from '../src/lib/jerusalem';
import { useJournal } from '../src/state/journal';
import { useSettings, type Tradition } from '../src/state/settings';
import { useTheme } from '../src/theme/ThemeProvider';
import type { ColorSchemePreference } from '../src/theme/resolve';

export default function SettingsScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const language = useSettings((s) => s.language);
  const themePref = useSettings((s) => s.themePref);
  const setThemePref = useSettings((s) => s.setThemePref);
  const tradition = useSettings((s) => s.tradition);
  const setTradition = useSettings((s) => s.setTradition);
  const clearJournal = useJournal((s) => s.clear);
  const journalCount = useJournal((s) => s.entries.length);
  const compassMode = useSettings((s) => s.compassMode);
  const setCompassMode = useSettings((s) => s.setCompassMode);

  const languages: Option<Language>[] = [
    { value: 'en', label: t('settings.language.en') },
    { value: 'he', label: t('settings.language.he') },
  ];
  const themes: Option<ColorSchemePreference>[] = [
    { value: 'system', label: t('settings.theme.system') },
    { value: 'light', label: t('settings.theme.light') },
    { value: 'dark', label: t('settings.theme.dark') },
  ];
  const traditions: Option<Tradition>[] = [
    { value: 'ashkenazi', label: t('settings.tradition.ashkenazi') },
    { value: 'sephardi', label: t('settings.tradition.sephardi') },
  ];
  const compassModes: Option<BearingMode>[] = [
    { value: 'greatCircle', label: t('settings.compass.greatCircle') },
    { value: 'rhumb', label: t('settings.compass.rhumb') },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <Section title={t('settings.language.label')}>
        <Segmented
          testID="language"
          options={languages}
          value={language}
          onChange={(lang) => void setLanguage(lang)}
        />
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
          {t('settings.language.restartHint')}
        </Text>
      </Section>
      <Section title={t('settings.theme.label')}>
        <Segmented testID="theme" options={themes} value={themePref} onChange={setThemePref} />
      </Section>
      <Section title={t('settings.tradition.label')}>
        <Segmented testID="tradition" options={traditions} value={tradition} onChange={setTradition} />
      </Section>
      <Section title={t('settings.partner.label')}>
        <SettingsLink href="/partner" label={t('settings.partner.open')} testID="open-partner" />
      </Section>
      <Section title={t('settings.reminders.label')}>
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
          {t('settings.reminders.hint')}
        </Text>
        <Link href="/reminders" asChild>
          <Button label={t('settings.reminders.open')} testID="settings-reminders" />
        </Link>
      </Section>
      <Section title={t('settings.reading.label')}>
        <SettingsLink href="/text-style" label={t('textStyle.title')} testID="open-text-style" />
      </Section>
      <LocationForm />
      <Section title={t('settings.compass.label')}>
        <Segmented testID="compass-mode" options={compassModes} value={compassMode} onChange={setCompassMode} />
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
          {t('settings.compass.explain')}
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
          {t('settings.compass.rabbi')}
        </Text>
      </Section>
      <Section title={t('personalDates.title')}>
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
          {t('personalDates.settingsHint')}
        </Text>
        <SettingsLink href="/dates" label={t('personalDates.open')} testID="open-dates" />
      </Section>
      <Section title={t('journal.title')}>
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
          {t('journal.settingsHint')}
        </Text>
        <SettingsLink href="/journal" label={t('journal.open')} testID="open-journal" />
        <Button
          testID="journal-wipe"
          label={t('journal.wipe')}
          disabled={journalCount === 0}
          onPress={() =>
            Alert.alert(t('journal.wipeTitle'), t('journal.wipeBody'), [
              { text: t('journal.cancel'), style: 'cancel' },
              { text: t('journal.wipeConfirm'), style: 'destructive', onPress: clearJournal },
            ])
          }
        />
      </Section>
      <Section title={t('about.title')}>
        <SettingsLink href="/about" label={t('about.title')} testID="open-about" />
      </Section>
    </ScrollView>
  );
}
