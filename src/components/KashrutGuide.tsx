import { GuideScreen } from '../../src/components/GuideScreen';
import { getKashrutFact } from '../../src/lib/daily';
import { civilDay } from '../../src/lib/time';
import { useSettings } from '../../src/state/settings';

export default function KashrutScreen() {
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const today = civilDay(new Date(), timeZone);

  return <GuideScreen section="kashrut" fact={getKashrutFact(today, tradition)} tradition={tradition} lang={lang} />;
}
