import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { Line, Panel, PrivateScreen, useFamilyContext } from '../../src/components/family/parts';
import { Button } from '../../src/components/FormControls';
import { formatCivil, toHebrew } from '../../src/lib/familyPurity';
import { useFamilyPurity } from '../../src/state/familyPurity';

/** A plain list of saved entries with per-entry delete. No statistics and no charts. */
export default function FamilyPurityHistory() {
  const { t } = useTranslation();
  const { lang } = useFamilyContext();
  const entries = useFamilyPurity((s) => s.entries);
  const remove = useFamilyPurity((s) => s.removeEntry);

  return (
    <PrivateScreen testID="fp-history">
      {entries.length === 0 ? <Line testID="fp-history-empty">{t('fp.history.empty')}</Line> : null}
      {entries.map((e) => (
        <Panel key={e.id} testID={`fp-history-${e.id}`}>
          <Line>{t('fp.history.line', { date: `${formatCivil(e.dayOne, lang)} (${toHebrew(e.dayOne, lang)})` })}</Line>
          <Button
            testID={`fp-history-remove-${e.id}`}
            label={t('fp.history.remove')}
            onPress={() =>
              Alert.alert(t('fp.history.removeTitle'), t('fp.history.removeBody'), [
                { text: t('fp.deleteAll.cancel'), style: 'cancel' },
                { text: t('fp.history.remove'), style: 'destructive', onPress: () => remove(e.id) },
              ])
            }
          />
        </Panel>
      ))}
    </PrivateScreen>
  );
}
