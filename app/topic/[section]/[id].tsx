import { Stack, useLocalSearchParams } from 'expo-router';

import { GuideTopicView } from '../../../src/components/GuideTopicView';
import { getGuideTopic, isGuideSection } from '../../../src/lib/guide';
import { useSettings } from '../../../src/state/settings';

export default function TopicScreen() {
  const { section, id } = useLocalSearchParams<{ section: string; id: string }>();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const topic = isGuideSection(section) && id ? getGuideTopic(section, id, tradition) : null;

  return (
    <>
      <Stack.Screen options={{ title: topic ? (lang === 'he' ? topic.titleHe : topic.titleEn) : '' }} />
      <GuideTopicView topic={topic} lang={lang} />
    </>
  );
}
