import { useEffect, useState } from 'react';

import { GuideScreen } from './GuideScreen';
import { ShabbatChecklistCard } from './ShabbatChecklistCard';
import { ShabbatTimesCard } from './ShabbatTimesCard';
import { getShabbatFact } from '../lib/daily';
import { upcomingShabbat } from '../lib/shabbat';
import { checklistWeekKey } from '../lib/shabbatChecklist';
import { civilDay } from '../lib/time';
import { useSettings } from '../state/settings';

/** The current time, refreshed every minute so the week's times roll over after havdalah. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** The Shabbat guide: fact, this week's times, the preparation checklist and the list of topics. */
export function ShabbatGuide() {
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const location = useSettings((s) => s.location);
  const candleLightingMinutes = useSettings((s) => s.candleLightingMinutes);
  const havdalahMinutes = useSettings((s) => s.havdalahMinutes);
  const now = useNow();
  const today = civilDay(now, location?.timeZone);
  const window = location ? upcomingShabbat(now, location, { candleLightingMinutes, havdalahMinutes }) : null;

  return (
    <GuideScreen section="shabbat" fact={getShabbatFact(today, tradition)} tradition={tradition} lang={lang}>
      <ShabbatTimesCard
        now={now}
        location={location}
        lang={lang}
        candleLightingMinutes={candleLightingMinutes}
        havdalahMinutes={havdalahMinutes}
      />
      <ShabbatChecklistCard
        weekKey={checklistWeekKey(now, window?.id ?? null, location?.timeZone)}
        lang={lang}
        yomTov={window?.kind === 'both'}
      />
    </GuideScreen>
  );
}
