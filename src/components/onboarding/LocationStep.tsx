import * as ExpoLocation from 'expo-location';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Switch, Text, View } from 'react-native';

import { isInIsraelApprox } from '../../lib/geo';
import { useSettings, type Location } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { Button, Field } from '../FormControls';
import { LocationForm } from '../LocationForm';
import { StepHeader } from './StepHeader';

/** The device's IANA time zone (e.g. "Europe/London"). */
export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

/**
 * Ask for foreground permission and read the position. This stays on the device; naming the
 * place (reverse geocoding) is a separate, opt-in step because it sends the coordinates out.
 */
async function locateDevice(name: string): Promise<Location | 'denied' | 'failed'> {
  try {
    const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (status !== 'granted') return 'denied';
    const position =
      (await ExpoLocation.getLastKnownPositionAsync()) ??
      (await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced }));
    const { latitude, longitude } = position.coords;
    return {
      name,
      latitude,
      longitude,
      timeZone: deviceTimeZone(),
      israel: isInIsraelApprox(latitude, longitude),
    };
  } catch {
    return 'failed';
  }
}

/** Opt-in: ask the phone's map service for a place name. Sends the coordinates off-device. */
async function lookUpPlaceName(location: Location): Promise<string | null> {
  try {
    const [place] = await ExpoLocation.reverseGeocodeAsync({
      latitude: location.latitude,
      longitude: location.longitude,
    });
    return place?.city ?? place?.district ?? place?.region ?? null;
  } catch {
    return null;
  }
}

type Status = 'locating' | 'denied' | 'failed' | 'lookupFailed' | null;

export function LocationStep() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const location = useSettings((s) => s.location);
  const setLocation = useSettings((s) => s.setLocation);
  const [manual, setManual] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  const locate = async () => {
    setManual(false);
    setStatus('locating');
    const result = await locateDevice(t('onboarding.location.myLocation'));
    if (typeof result === 'string') {
      setStatus(result);
      return;
    }
    setLocation(result);
    setStatus(null);
  };

  const lookUp = async () => {
    if (!location) return;
    setStatus(null);
    const name = await lookUpPlaceName(location);
    const current = useSettings.getState().location;
    if (!name || !current) {
      setStatus('lookupFailed');
      return;
    }
    setLocation({ ...current, name });
  };

  const muted = { color: theme.colors.textMuted, fontSize: theme.font.sm };

  return (
    <View style={{ gap: theme.spacing.md }}>
      <StepHeader title={t('onboarding.location.title')} body={t('onboarding.location.body')} />
      <Button
        primary
        label={t('onboarding.location.useDevice')}
        testID="onboarding-location-device"
        onPress={() => void locate()}
      />
      <Button
        label={t('onboarding.location.manual')}
        testID="onboarding-location-manual"
        onPress={() => {
          setStatus(null);
          setManual(true);
        }}
      />
      {status ? (
        <Text
          testID="onboarding-location-status"
          accessibilityRole={status === 'locating' ? undefined : 'alert'}
          style={{ color: status === 'locating' ? theme.colors.textMuted : theme.colors.danger }}
        >
          {t(`onboarding.location.${status}`)}
        </Text>
      ) : null}
      {manual ? (
        <LocationForm defaultTimeZone={deviceTimeZone()} autoIsrael />
      ) : location ? (
        <View
          style={{
            gap: theme.spacing.sm,
            padding: theme.spacing.md,
            borderRadius: theme.radius.md,
            backgroundColor: theme.colors.surface,
            borderWidth: 1,
            borderColor: theme.colors.border,
          }}
        >
          <Field
            label={t('settings.location.name')}
            testID="onboarding-location-name"
            value={location.name}
            onChangeText={(name) => setLocation({ ...location, name })}
          />
          <Button
            label={t('onboarding.location.lookUp')}
            testID="onboarding-location-lookup"
            onPress={() => void lookUp()}
          />
          <Text style={muted}>{t('onboarding.location.lookUpNote')}</Text>
          <Text style={muted}>{t('onboarding.location.timeZone', { timeZone: location.timeZone })}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>
              {t('onboarding.location.israel')}
            </Text>
            <Switch
              testID="onboarding-israel"
              accessibilityLabel={t('onboarding.location.israel')}
              value={location.israel}
              onValueChange={(israel) => setLocation({ ...location, israel })}
            />
          </View>
          <Text style={muted}>{t('onboarding.location.israelHint')}</Text>
        </View>
      ) : null}
    </View>
  );
}
