import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from './FormControls';
import { Card, CardText } from './Card';
import { GuideScreen } from './GuideScreen';
import { HomeChecklistCard } from './HomeChecklistCard';
import { useSettings } from '../state/settings';

/** The Family guide: a short welcome, then the list of topics. No fact of the day and nothing tracked. */
export function FamilyGuide() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  // The private helper's entry point exists only while the Settings switch is on.
  const familyPurityOn = useSettings((s) => s.familyPurityEnabled);

  return (
    <GuideScreen section="family" tradition={tradition} lang={lang}>
      <HomeChecklistCard tradition={tradition} />
      <Card title={t('family.title')} testID="family-intro">
        <CardText>{t('family.intro')}</CardText>
      </Card>
      {familyPurityOn ? (
        <Card title={t('fp.guideCard.title')} testID="family-private-card">
          <CardText>{t('fp.guideCard.body')}</CardText>
          <Link href="/family-purity" asChild>
            <Button testID="open-family-purity" label={t('fp.guideCard.open')} />
          </Link>
        </Card>
      ) : null}
    </GuideScreen>
  );
}
