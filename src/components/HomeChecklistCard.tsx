import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { homeChecklistProgress } from '../lib/homeChecklist';
import type { Tradition } from '../lib/daily';
import { useHomeChecklist } from '../state/homeChecklist';
import { useTheme } from '../theme/ThemeProvider';
import { Card, CardText } from './Card';
import { Button } from './FormControls';

/** Guide → Family entry to the home setup checklist, with a gentle count. Ticks stay on-device. */
export function HomeChecklistCard({ tradition }: { tradition: Tradition }) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const done = useHomeChecklist((s) => s.done);
  const { done: count, total } = homeChecklistProgress(done, tradition);

  return (
    <Card title={t('homeChecklist.title')} testID="home-checklist-card">
      <CardText>{t('homeChecklist.cardBody')}</CardText>
      <Text testID="home-checklist-card-progress" style={{ color: theme.colors.textMuted, fontSize: theme.font.sm }}>
        {t('homeChecklist.progress', { done: count, total })}
      </Text>
      <Link href="/home-checklist" asChild>
        <Button testID="open-home-checklist" label={t('homeChecklist.open')} />
      </Link>
    </Card>
  );
}
