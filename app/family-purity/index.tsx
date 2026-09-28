import { Redirect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { EntrySummary } from '../../src/components/family/EntrySummary';
import { confirmDeleteAll, Line, Panel, PrivateScreen } from '../../src/components/family/parts';
import { Button, SettingsLink } from '../../src/components/FormControls';
import { useFamilyPurity } from '../../src/state/familyPurity';

/** Home of the private helper: the current entry's dates, then the menu. No streaks, XP or badges. */
export default function FamilyPurityHome() {
  const { t } = useTranslation();
  const router = useRouter();
  const introSeen = useFamilyPurity((s) => s.introSeen);
  const entry = useFamilyPurity((s) => s.entries[0]);

  if (!introSeen) return <Redirect href="/family-purity/intro" />;

  return (
    <PrivateScreen testID="fp-home">
      {entry ? (
        <>
          <EntrySummary entry={entry} />
          <Button
            testID="fp-edit"
            label={t('fp.home.edit')}
            onPress={() => router.push({ pathname: '/family-purity/entry', params: { id: entry.id } })}
          />
        </>
      ) : (
        <Panel>
          <Line testID="fp-empty">{t('fp.home.empty')}</Line>
        </Panel>
      )}
      <Button testID="fp-add" label={t('fp.home.add')} primary onPress={() => router.push('/family-purity/entry')} />
      <SettingsLink href="/family-purity/customs" label={t('fp.menu.customs')} testID="fp-menu-customs" />
      <SettingsLink href="/family-purity/converter" label={t('fp.menu.converter')} testID="fp-menu-converter" />
      <SettingsLink href="/family-purity/reminders" label={t('fp.menu.reminders')} testID="fp-menu-reminders" />
      <SettingsLink href="/family-purity/history" label={t('fp.menu.history')} testID="fp-menu-history" />
      <SettingsLink href="/family-purity/privacy" label={t('fp.menu.privacy')} testID="fp-menu-privacy" />
      <SettingsLink href="/family-purity/intro" label={t('fp.menu.intro')} testID="fp-menu-intro" />
      <Button testID="fp-delete-all" label={t('fp.deleteAll.label')} onPress={() => confirmDeleteAll(t, () => router.replace('/guide'))} />
    </PrivateScreen>
  );
}
