import { HomeChecklistView } from '../src/components/HomeChecklistView';
import { useSettings } from '../src/state/settings';

export default function HomeChecklistScreen() {
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  return <HomeChecklistView lang={lang} tradition={tradition} />;
}
