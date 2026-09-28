import { Redirect, useRouter } from 'expo-router';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Text, View } from 'react-native';

import { shouldRelock } from '../../lib/familyPurity';
import { authenticate } from '../../services/deviceLock';
import { useFamilyLock, useFamilyPurity } from '../../state/familyPurity';
import { useSettings } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { Button } from '../FormControls';

/** Plain full-screen cover: nothing of the helper shows in the app switcher. */
export function PrivacyCover() {
  const { theme } = useTheme();
  return (
    <View
      testID="fp-cover"
      style={{ ...fill, backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ color: theme.colors.primaryText, fontSize: theme.font.xl, fontWeight: '700' }}>Daily Keruv</Text>
    </View>
  );
}

const fill = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

function LockScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const unlock = useFamilyLock((s) => s.unlock);
  const [state, setState] = useState<'checking' | 'failed'>('checking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void authenticate(t('fp.lock.reason')).then((result) => {
      if (cancelled) return;
      // A phone with no screen lock has nothing to ask; the Privacy screen says so.
      if (result === 'failed') setState('failed');
      else unlock();
    });
    return () => {
      cancelled = true;
    };
  }, [attempt, t, unlock]);

  return (
    <View
      testID="fp-lock"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.spacing.md,
        padding: theme.spacing.xl,
        backgroundColor: theme.colors.background,
      }}
    >
      <Text accessibilityRole="header" style={{ color: theme.colors.text, fontSize: theme.font.xl, fontWeight: '700' }}>
        {t('fp.lock.title')}
      </Text>
      {state === 'failed' ? (
        <>
          <Button
            testID="fp-lock-retry"
            label={t('fp.lock.retry')}
            primary
            onPress={() => {
              setState('checking');
              setAttempt((n) => n + 1);
            }}
          />
          <Button testID="fp-lock-back" label={t('fp.lock.back')} onPress={() => router.replace('/guide')} />
        </>
      ) : null}
    </View>
  );
}

function Guarded({ children }: { children: ReactNode }) {
  // Blocks screenshots and hides the app-switcher preview on Android; iOS support is partial,
  // which is why the cover below is also shown whenever the app is not active.
  usePreventScreenCapture('family-purity');
  const loaded = useFamilyPurity((s) => s.loaded);
  const lockEnabled = useFamilyPurity((s) => s.lockEnabled);
  const unlocked = useFamilyLock((s) => s.unlocked);
  // Only a definite background or inactive state is covered; an unknown start-up state is not.
  const [active, setActive] = useState(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');

  useEffect(() => {
    void useFamilyPurity.getState().load();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const lock = useFamilyLock.getState();
      if (state === 'active') {
        if (shouldRelock(lock.backgroundedAt, Date.now())) lock.lock();
        lock.setBackgroundedAt(null);
        setActive(true);
      } else {
        if (lock.backgroundedAt === null) lock.setBackgroundedAt(Date.now());
        setActive(false);
      }
    });
    return () => sub.remove();
  }, []);

  if (!loaded) return <PrivacyCover />;
  // The lock screen shows nothing private, and the system prompt makes the app inactive, so it stays up.
  if (lockEnabled && !unlocked) return <LockScreen />;
  return (
    <View style={{ flex: 1 }}>
      {children}
      {active ? null : <PrivacyCover />}
    </View>
  );
}

/**
 * The gate for every private family purity screen (used once, by the route layout, so no screen
 * can be reached around it). Off: redirects to the Guide without a trace. On: loads the data, asks for
 * the lock if it is set, and covers the screen while the app is in the background.
 */
export function FamilyGate({ children }: { children: ReactNode }) {
  const enabled = useSettings((s) => s.familyPurityEnabled);
  if (!enabled) return <Redirect href="/guide" />;
  return <Guarded>{children}</Guarded>;
}
