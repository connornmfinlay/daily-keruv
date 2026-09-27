import { useEffect, useState } from 'react';

import { GuideScreen } from '../../src/components/GuideScreen';
import { ShabbatTimesCard } from '../../src/components/ShabbatTimesCard';
import { getShabbatFact } from '../../src/lib/daily';
import { civilDay } from '../../src/lib/time';
import { useSettings } from '../../src/state/settings';

/** The current time, refreshed every minute so the week's times roll over after havdalah. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function ShabbatScreen() {
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const location = useSettings((s) => s.location);
  const candleLightingMinutes = useSettings((s) => s.candleLightingMinutes);
  const havdalahMinutes = useSettings((s) => s.havdalahMinutes);
  const now = useNow();
  const today = civilDay(now, location?.timeZone);

  return (
    <GuideScreen section="shabbat" fact={getShabbatFact(today, tradition)} tradition={tradition} lang={lang}>
      <ShabbatTimesCard
        now={now}
        location={location}
        lang={lang}
        candleLightingMinutes={candleLightingMinutes}
        havdalahMinutes={havdalahMinutes}
      />
    </GuideScreen>
  );
}
