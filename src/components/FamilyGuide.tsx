import { useTranslation } from 'react-i18next';

import { Card, CardText } from './Card';
import { GuideScreen } from './GuideScreen';
import { useSettings } from '../state/settings';

/** The Family guide: a short welcome, then the list of topics. No fact of the day and nothing tracked. */
export function FamilyGuide() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);

  return (
    <GuideScreen section="family" tradition={tradition} lang={lang}>
      <Card title={t('family.title')} testID="family-intro">
        <CardText>{t('family.intro')}</CardText>
      </Card>
    </GuideScreen>
  );
}
