import { Link } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Switch, Text, View } from 'react-native';

import { Button, Field, Section, Segmented, SettingsLink, type Option } from '../src/components/FormControls';
import { setLanguage, type Language } from '../src/i18n';
import type { BearingMode } from '../src/lib/jerusalem';
import {
  parseLocationInput,
  useSettings,
  type LocationField,
  type Tradition,
} from '../src/state/settings';
import { useTheme } from '../src/theme/ThemeProvider';
import type { ColorSchemePreference } from '../src/theme/resolve';

function LocationForm() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const location = useSettings((s) => s.location);
  const setLocation = useSettings((s) => s.setLocation);
  const [name, setName] = useState(location?.name ?? '');
  const [latitude, setLatitude] = useState(location ? String(location.latitude) : '');
  const [longitude, setLongitude] = useState(location ? String(location.longitude) : '');
  const [timeZone, setTimeZone] = useState(location?.timeZone ?? '');
  const [israel, setIsrael] = useState(location?.israel ?? false);
  const [status, setStatus] = useState<{ error: LocationField } | 'saved' | null>(null);

  const save = () => {
    const result = parseLocationInput({ name, latitude, longitude, timeZone, israel });
    if (!result.ok) {
      setStatus({ error: result.error });
      return;
    }
    setLocation(result.location);
    setStatus('saved');
  };

  const clear = () => {
    setLocation(null);
    setName('');
    setLatitude('');
    setLongitude('');
    setTimeZone('');
    setIsrael(false);
    setStatus(null);
  };

  return (
    <Section title={t('settings.location.label')}>
      <Text testID="location-current" style={{ color: theme.colors.textMuted }}>
        {location ? t('settings.location.current', { name: location.name }) : t('settings.location.none')}
      </Text>
      <Field
        label={t('settings.location.name')}
        testID="location-name"
        value={name}
        onChangeText={setName}
      />
      <Field
        label={t('settings.location.latitude')}
        testID="location-latitude"
        value={latitude}
        onChangeText={setLatitude}
        keyboardType="numbers-and-punctuation"
      />
      <Field
        label={t('settings.location.longitude')}
        testID="location-longitude"
        value={longitude}
        onChangeText={setLongitude}
        keyboardType="numbers-and-punctuation"
      />
      <Field
        label={t('settings.location.timeZone')}
        testID="location-timezone"
        value={timeZone}
        onChangeText={setTimeZone}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>
          {t('settings.location.israel')}
        </Text>
        <Switch
          testID="location-israel"
          accessibilityLabel={t('settings.location.israel')}
          value={israel}
          onValueChange={setIsrael}
        />
      </View>
      {status === 'saved' ? (
        <Text testID="location-status" style={{ color: theme.colors.success }}>
          {t('settings.location.saved')}
        </Text>
      ) : status ? (
        <Text testID="location-status" accessibilityRole="alert" style={{ color: theme.colors.danger }}>
          {t(`settings.location.errors.${status.error}`)}
        </Text>
      ) : null}
      <Button primary label={t('settings.location.save')} testID="location-save" onPress={save} />
      {location ? (
        <Button label={t('settings.location.clear')} testID="location-clear" onPress={clear} />
      ) : null}
    </Section>
  );
}

export default function SettingsScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const language = useSettings((s) => s.language);
  const themePref = useSettings((s) => s.themePref);
  const setThemePref = useSettings((s) => s.setThemePref);
  const tradition = useSettings((s) => s.tradition);
  const setTradition = useSettings((s) => s.setTradition);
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
      <Section title={t('about.title')}>
        <SettingsLink href="/about" label={t('about.title')} testID="open-about" />
      </Section>
    </ScrollView>
  );
}
