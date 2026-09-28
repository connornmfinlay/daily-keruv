import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Switch, Text, View } from 'react-native';

import { isInIsraelApprox } from '../lib/geo';
import {
  parseLocationInput,
  useSettings,
  type Location,
  type LocationField,
} from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';
import { Button, Field, Section } from './FormControls';

type Props = {
  /** Pre-fill the time zone when no location is saved yet (e.g. the device's zone). */
  defaultTimeZone?: string;
  /** Default the "in Israel" switch from the coordinates until the user flips it. */
  autoIsrael?: boolean;
  onSaved?: (location: Location) => void;
};

/** Manual location entry (name, coordinates, time zone, in Israel), saved to settings. */
export function LocationForm({ defaultTimeZone = '', autoIsrael = false, onSaved }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const location = useSettings((s) => s.location);
  const setLocation = useSettings((s) => s.setLocation);
  const [name, setName] = useState(location?.name ?? '');
  const [latitude, setLatitude] = useState(location ? String(location.latitude) : '');
  const [longitude, setLongitude] = useState(location ? String(location.longitude) : '');
  const [timeZone, setTimeZone] = useState(location?.timeZone ?? defaultTimeZone);
  const [israel, setIsrael] = useState(location?.israel ?? false);
  const [israelTouched, setIsraelTouched] = useState(false);
  const [status, setStatus] = useState<{ error: LocationField } | 'saved' | null>(null);

  const updateCoords = (lat: string, lon: string) => {
    setLatitude(lat);
    setLongitude(lon);
    if (autoIsrael && !israelTouched) setIsrael(isInIsraelApprox(Number(lat), Number(lon)));
  };

  const save = () => {
    const result = parseLocationInput({ name, latitude, longitude, timeZone, israel });
    if (!result.ok) {
      setStatus({ error: result.error });
      return;
    }
    setLocation(result.location);
    setStatus('saved');
    onSaved?.(result.location);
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
        onChangeText={(v) => updateCoords(v, longitude)}
        keyboardType="numbers-and-punctuation"
      />
      <Field
        label={t('settings.location.longitude')}
        testID="location-longitude"
        value={longitude}
        onChangeText={(v) => updateCoords(latitude, v)}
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
          onValueChange={(v) => {
            setIsraelTouched(true);
            setIsrael(v);
          }}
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
