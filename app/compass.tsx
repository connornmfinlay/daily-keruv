import * as Location from 'expo-location';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { CompassDial } from '../src/components/CompassDial';
import { useFacingState } from '../src/components/useFacingState';
import { getNextPrayer } from '../src/lib/calendar';
import { needsCalibration, resolveHeading, type ResolvedHeading } from '../src/lib/facing';
import { bearingToJerusalem, distanceKm, relativeAngle, TEMPLE_MOUNT, type LatLng } from '../src/lib/jerusalem';
import { isShortlyBeforePrayer } from '../src/lib/progress';
import { civilDay } from '../src/lib/time';
import { useProgress } from '../src/state/progress';
import { useSettings } from '../src/state/settings';
import { useTheme } from '../src/theme/ThemeProvider';

type HeadingState = { resolved: ResolvedHeading | null; accuracy: number } | 'unavailable' | null;

/** The device position if location permission is granted; null otherwise. Never stored. */
function useDevicePosition(): { coords: LatLng | null; ready: boolean } {
  const [coords, setCoords] = useState<LatLng | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const pos =
          (await Location.getLastKnownPositionAsync()) ??
          (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
        if (active) setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      } catch {
        // Fall back to the saved settings location.
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  return { coords, ready };
}

/** Live heading from the device compass, starting once location permission has been asked. */
function useHeading(enabled: boolean): HeadingState {
  const [state, setState] = useState<HeadingState>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let sub: Location.LocationSubscription | null = null;
    Location.watchHeadingAsync(
      (h) => {
        if (active) setState({ resolved: resolveHeading(h), accuracy: h.accuracy });
      },
      () => {
        if (active) setState('unavailable');
      },
    )
      .then((s) => {
        if (active) sub = s;
        else s.remove();
      })
      .catch(() => {
        if (active) setState('unavailable');
      });
    return () => {
      active = false;
      sub?.remove();
    };
  }, [enabled]);
  return state;
}

export default function CompassScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const saved = useSettings((s) => s.location);
  const mode = useSettings((s) => s.compassMode);
  const device = useDevicePosition();
  const headingState = useHeading(device.ready);

  const from: LatLng | null = device.coords ?? saved;
  const bearing = from ? bearingToJerusalem(from, mode) : null;
  const resolved = headingState && headingState !== 'unavailable' ? headingState.resolved : null;
  const heading = resolved?.heading ?? null;
  const facing = useFacingState(heading, bearing);
  const recordAction = useProgress((s) => s.recordAction);

  // Facing Jerusalem shortly before a prayer earns a little XP (once a day).
  useEffect(() => {
    if (!facing || !saved) return;
    const now = new Date();
    if (isShortlyBeforePrayer(now, getNextPrayer(now, saved))) {
      recordAction({ type: 'compassUsedBeforePrayer' }, civilDay(now, saved.timeZone));
    }
  }, [facing, saved, recordAction]);

  const muted = { color: theme.colors.textMuted, fontSize: theme.font.sm, textAlign: 'center' as const };
  const body = { color: theme.colors.text, fontSize: theme.font.md, textAlign: 'center' as const };

  let status: string;
  if (headingState === 'unavailable') status = t('compass.unavailable');
  else if (heading === null || bearing === null) status = t('compass.waiting');
  else if (facing) status = t('compass.facing');
  else {
    const turn = relativeAngle(heading, bearing);
    status = t(turn > 0 ? 'compass.turnRight' : 'compass.turnLeft', { deg: Math.round(Math.abs(turn)) });
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
    >
      {from === null ? (
        device.ready ? (
          <View style={{ gap: theme.spacing.sm }}>
            <Text testID="compass-no-location" style={body}>
              {t('compass.noLocation')}
            </Text>
            <Link href="/settings" asChild>
              <Pressable testID="compass-open-settings" accessibilityRole="link">
                <Text style={{ ...body, color: theme.colors.primary, fontWeight: '600' }}>
                  {t('compass.openSettings')}
                </Text>
              </Pressable>
            </Link>
          </View>
        ) : (
          <Text style={body}>{t('compass.waiting')}</Text>
        )
      ) : (
        <>
          <CompassDial
            heading={heading}
            bearing={bearing}
            facing={facing}
            cardinals={[
              t('compass.cardinal.n'),
              t('compass.cardinal.e'),
              t('compass.cardinal.s'),
              t('compass.cardinal.w'),
            ]}
          />
          <Text
            testID="compass-status"
            accessibilityLiveRegion="polite"
            style={{
              ...body,
              fontSize: theme.font.lg,
              fontWeight: '600',
              color: facing ? theme.colors.accent : theme.colors.text,
            }}
          >
            {status}
          </Text>
          {bearing !== null ? (
            <Text testID="compass-bearing" style={body}>
              {t('compass.bearing', { deg: Math.round(bearing) })}
            </Text>
          ) : null}
          <Text testID="compass-distance" style={body}>
            {t('compass.distance', { km: Math.round(distanceKm(from, TEMPLE_MOUNT)) })}
          </Text>
          <Text testID="compass-mode" style={muted}>
            {t('compass.mode', { mode: t(`settings.compass.${mode}`) })}
          </Text>
          <Text testID="compass-source" style={muted}>
            {device.coords
              ? t('compass.usingDevice')
              : t('compass.usingSaved', { name: saved?.name ?? '' })}
          </Text>
          {headingState && headingState !== 'unavailable' && needsCalibration(headingState.accuracy) ? (
            <Text testID="compass-calibrate" accessibilityRole="alert" style={{ ...body, color: theme.colors.accent }}>
              {t('compass.calibrate')}
            </Text>
          ) : null}
          {resolved?.source === 'magnetic' ? (
            <Text testID="compass-magnetic" style={muted}>
              {t('compass.magnetic')}
            </Text>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
