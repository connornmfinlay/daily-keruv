import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { GuideTopicView } from '../../../src/components/GuideTopicView';
import { HolidayView } from '../../../src/components/HolidayView';
import { getGuideTopic, isGuideSection } from '../../../src/lib/guide';
import { getHoliday, upcomingHolidays } from '../../../src/lib/holidays';
import { useSettings } from '../../../src/state/settings';

function GuideTopicScreen({ section, id }: { section: string; id: string | undefined }) {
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

function HolidayScreen({ id }: { id: string | undefined }) {
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const location = useSettings((s) => s.location);
  const [now] = useState(() => new Date());
  const timeZone = location?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const israel = location?.israel ?? false;
  const holiday = id ? getHoliday(id, tradition) : null;
  const occurrence = useMemo(
    () => upcomingHolidays(now, timeZone, israel).find((o) => o.id === id) ?? null,
    [now, timeZone, israel, id],
  );

  return (
    <>
      <Stack.Screen options={{ title: holiday ? (lang === 'he' ? holiday.titleHe : holiday.titleEn) : '' }} />
      <HolidayView holiday={holiday} occurrence={occurrence} lang={lang} />
    </>
  );
}

export default function TopicScreen() {
  const { section, id } = useLocalSearchParams<{ section: string; id: string }>();
  return section === 'holidays' ? <HolidayScreen id={id} /> : <GuideTopicScreen section={section} id={id} />;
}
