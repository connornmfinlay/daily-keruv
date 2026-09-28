import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { confirmDeleteAll, Line, Panel, PrivateScreen } from '../../src/components/family/parts';
import { Button, Segmented, type Option } from '../../src/components/FormControls';
import { hasDeviceLock } from '../../src/services/deviceLock';
import { useFamilyPurity } from '../../src/state/familyPurity';

/** What is stored and where, the optional lock, and one-tap delete. */
export default function FamilyPurityPrivacy() {
  const { t } = useTranslation();
  const router = useRouter();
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
      // Nothing to unlock with: say so plainly and leave the lock off.
      setNoDeviceLock(true);
    }
  };

  return (
    <PrivateScreen testID="fp-privacy">
      <Line>{t('fp.privacy.stored')}</Line>
      <Panel title={t('fp.privacy.lock')}>
        <Line muted>{t('fp.privacy.lockHelp')}</Line>
        <Segmented testID="fp-lock" options={options} value={lockEnabled ? 'on' : 'off'} onChange={(v) => void changeLock(v)} />
        {noDeviceLock ? <Line testID="fp-no-device-lock">{t('fp.privacy.noDeviceLock')}</Line> : null}
      </Panel>
      <Button testID="fp-privacy-delete" label={t('fp.deleteAll.label')} onPress={() => confirmDeleteAll(t, () => router.replace('/guide'))} />
    </PrivateScreen>
  );
}
