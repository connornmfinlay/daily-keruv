import { ParshaView } from '../src/components/ParshaView';
import { civilDay, localNoon } from '../src/lib/time';
import { useSettings } from '../src/state/settings';

/** Parsha of the week, opened from the Home parsha card. */
export default function ParshaScreen() {
  const lang = useSettings((s) => s.language);
  const location = useSettings((s) => s.location);
  const today = localNoon(civilDay(new Date(), location?.timeZone));
  return <ParshaView date={today} israel={location?.israel ?? false} lang={lang} />;
}
