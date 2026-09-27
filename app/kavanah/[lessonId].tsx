import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { LessonPlayer } from '../../src/components/kavanah/LessonPlayer';

export default function LessonScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ title: t('kavanah.lesson.title') }} />
      <LessonPlayer lessonId={String(lessonId ?? '')} />
    </>
  );
}
