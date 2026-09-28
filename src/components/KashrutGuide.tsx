import { GuideScreen } from './GuideScreen';
import { KashrutQuestionsCard } from './KashrutQuestionsCard';
import { getKashrutFact } from '../lib/daily';
import { civilDay } from '../lib/time';
import { useSettings } from '../state/settings';

/** The Kashrut guide: fact, common questions and the list of topics. */
export function KashrutGuide() {
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const today = civilDay(new Date(), timeZone);

  return (
    <GuideScreen
      section="kashrut"
      fact={getKashrutFact(today, tradition)}
      tradition={tradition}
      lang={lang}
    >
      <KashrutQuestionsCard tradition={tradition} lang={lang} />
    </GuideScreen>
  );
}
