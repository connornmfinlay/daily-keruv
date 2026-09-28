import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { Line, NumberStepper, Panel, PrivateScreen } from '../../src/components/family/parts';
import { Button, Segmented, type Option } from '../../src/components/FormControls';
import { CUSTOM_LIMITS, DEFAULT_CUSTOMS, type FamilyPurityCustoms } from '../../src/lib/familyPurity';
import { useFamilyPurity } from '../../src/state/familyPurity';
import { useTheme } from '../../src/theme/ThemeProvider';

type BoundaryKind = FamilyPurityCustoms['nightBoundary']['kind'];

/** The numbers and nightfall setting, as the user's rabbi or yoetzet gave them. Defaults are only starting points. */
export default function FamilyPurityCustomsScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const customs = useFamilyPurity((s) => s.customs);
  const setCustoms = useFamilyPurity((s) => s.setCustoms);
  const L = CUSTOM_LIMITS;
  const update = (patch: Partial<FamilyPurityCustoms>) => setCustoms({ ...customs, ...patch });
  const kinds: Option<BoundaryKind>[] = [
    { value: 'tzeit', label: t('fp.boundary.tzeit') },
    { value: 'sunset', label: t('fp.boundary.sunset') },
    { value: 'minutesAfterSunset', label: t('fp.customs.minutes') },
  ];
  const b = customs.nightBoundary;

  return (
    <PrivateScreen testID="fp-customs">
      <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>{t('fp.customs.intro')}</Text>
      <Panel>
        <NumberStepper
          testID="fp-min-days"
          label={t('fp.customs.minNiddahDays')}
          help={t('fp.customs.minNiddahDaysHelp')}
          value={customs.minNiddahDays}
          min={L.minNiddahDays.min}
          max={L.minNiddahDays.max}
          onChange={(n) => update({ minNiddahDays: n })}
        />
      </Panel>
      <Panel>
        <NumberStepper
          testID="fp-count-days"
          label={t('fp.customs.cleanDays')}
          help={t('fp.customs.cleanDaysHelp')}
          value={customs.cleanDays}
          min={L.cleanDays.min}
          max={L.cleanDays.max}
          onChange={(n) => update({ cleanDays: n })}
        />
      </Panel>
      <Panel>
        <NumberStepper
          testID="fp-margin"
          label={t('fp.customs.margin')}
          help={t('fp.customs.marginHelp')}
          value={customs.hefsekMarginMinutes}
          min={L.hefsekMarginMinutes.min}
          max={L.hefsekMarginMinutes.max}
          step={5}
          onChange={(n) => update({ hefsekMarginMinutes: n })}
        />
      </Panel>
      <Panel title={t('fp.customs.boundary')}>
        <Line muted>{t('fp.customs.boundaryHelp')}</Line>
        <Segmented
          testID="fp-boundary"
          options={kinds}
          value={b.kind}
          onChange={(kind) =>
            update({ nightBoundary: kind === 'minutesAfterSunset' ? { kind, minutes: 72 } : { kind } })
          }
        />
        {b.kind === 'minutesAfterSunset' ? (
          <NumberStepper
            testID="fp-boundary-minutes"
            label={t('fp.customs.minutes')}
            value={b.minutes}
            min={L.minutesAfterSunset.min}
            max={L.minutesAfterSunset.max}
            step={5}
            onChange={(minutes) => update({ nightBoundary: { kind: 'minutesAfterSunset', minutes } })}
          />
        ) : null}
      </Panel>
      <Line muted>{t('fp.customs.note')}</Line>
      <Button testID="fp-customs-reset" label={t('fp.customs.reset')} onPress={() => setCustoms(DEFAULT_CUSTOMS)} />
    </PrivateScreen>
  );
}
