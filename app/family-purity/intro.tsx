import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { Line, Panel, PrivateScreen } from '../../src/components/family/parts';
import { Button, Segmented, type Option } from '../../src/components/FormControls';
import { hasDeviceLock } from '../../src/services/deviceLock';
import { useFamilyPurity } from '../../src/state/familyPurity';
import { useTheme } from '../../src/theme/ThemeProvider';

const POINTS = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'] as const;

/** "How to use this responsibly": shown the first time and re-openable from the menu. Also offers the lock. */
export default function FamilyPurityIntro() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const markIntroSeen = useFamilyPurity((s) => s.markIntroSeen);
  const lockEnabled = useFamilyPurity((s) => s.lockEnabled);
  const setLockEnabled = useFamilyPurity((s) => s.setLockEnabled);
  const [noDeviceLock, setNoDeviceLock] = useState(false);
  const options: Option<'on' | 'off'>[] = [
    { value: 'off', label: t('fp.privacy.lockOff') },
    { value: 'on', label: t('fp.privacy.lockOn') },
  ];

  const changeLock = async (value: 'on' | 'off') => {
    if (value === 'off') {
      setNoDeviceLock(false);
      setLockEnabled(false);
    } else if (await hasDeviceLock()) {
      setNoDeviceLock(false);
      setLockEnabled(true);
    } else {
      setNoDeviceLock(true);
    }
  };

  return (
    <PrivateScreen testID="fp-intro">
      <Text accessibilityRole="header" style={{ color: theme.colors.text, fontSize: theme.font.xl, fontWeight: '700' }}>
        {t('fp.intro.title')}
      </Text>
      <Line>{t('fp.intro.lead')}</Line>
      {POINTS.map((p) => (
        <Line key={p}>{`• ${t(`fp.intro.${p}`)}`}</Line>
      ))}
      <Panel title={t('fp.privacy.lock')}>
        <Line muted>{t('fp.privacy.lockHelp')}</Line>
        <Segmented testID="fp-intro-lock" options={options} value={lockEnabled ? 'on' : 'off'} onChange={(v) => void changeLock(v)} />
        {noDeviceLock ? <Line testID="fp-no-device-lock">{t('fp.privacy.noDeviceLock')}</Line> : null}
      </Panel>
      <Button
        testID="fp-understand"
        label={t('fp.intro.understand')}
        primary
        onPress={() => {
          markIntroSeen();
          router.replace('/family-purity');
        }}
      />
      <Button testID="fp-learn-more" label={t('fp.intro.learnMore')} onPress={() => router.replace('/guide')} />
    </PrivateScreen>
  );
}
