import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Line, NumberStepper, Panel, PrivateScreen } from '../../src/components/family/parts';
import { Field, Segmented, type Option } from '../../src/components/FormControls';
import type { ReminderRule } from '../../src/lib/familyPurity';
import { useFamilyPurity } from '../../src/state/familyPurity';
import { useSettings } from '../../src/state/settings';

const HHMM = /^([01]?\d|2[0-3]):[0-5]\d$/;

function ReminderRow({ rule }: { rule: ReminderRule }) {
  const { t } = useTranslation();
  const update = useFamilyPurity((s) => s.updateReminder);
  const [text, setText] = useState(rule.at.type === 'clock' ? rule.at.hhmm : '15:00');
  const onOff: Option<'on' | 'off'>[] = [
    { value: 'off', label: t('fp.reminders.off') },
    { value: 'on', label: t('fp.reminders.on') },
  ];
  const kinds: Option<'clock' | 'zman'>[] = [
    { value: 'clock', label: t('fp.reminders.atClock') },
    { value: 'zman', label: t('fp.reminders.beforeSunset') },
  ];
  const days: Option<'0' | '1'>[] = [
    { value: '0', label: t('fp.reminders.sameDay') },
    { value: '1', label: t('fp.reminders.dayBefore') },
  ];
  const id = rule.id;

  return (
    <Panel title={t(`fp.reminders.${rule.kind}`)} testID={`fp-reminder-${id}`}>
      <Segmented
        testID={`fp-reminder-${id}-enabled`}
        options={onOff}
        value={rule.enabled ? 'on' : 'off'}
        onChange={(v) => update(id, { enabled: v === 'on' })}
      />
      <Segmented
        testID={`fp-reminder-${id}-days`}
        options={days}
        value={String(rule.daysBefore) as '0' | '1'}
        onChange={(v) => update(id, { daysBefore: v === '1' ? 1 : 0 })}
      />
      <Segmented
        testID={`fp-reminder-${id}-type`}
        options={kinds}
        value={rule.at.type}
        onChange={(type) =>
          update(id, {
            at: type === 'clock' ? { type, hhmm: HHMM.test(text) ? text : '15:00' } : { type, zman: 'sunset', offsetMinutes: -60 },
          })
        }
      />
      {rule.at.type === 'clock' ? (
        <Field
          label={t('fp.reminders.time')}
          testID={`fp-reminder-${id}-time`}
          value={text}
          onChangeText={(next) => {
            setText(next);
            if (HHMM.test(next)) update(id, { at: { type: 'clock', hhmm: next } });
          }}
          keyboardType="numbers-and-punctuation"
        />
      ) : (
        <NumberStepper
          testID={`fp-reminder-${id}-minutes`}
          label={t('fp.reminders.beforeSunset')}
          value={Math.abs(rule.at.offsetMinutes)}
          min={0}
          max={180}
          step={5}
          onChange={(n) => update(id, { at: { type: 'zman', zman: 'sunset', offsetMinutes: -n } })}
        />
      )}
    </Panel>
  );
}

/** Optional reminders with one neutral text. All off until turned on; the shared planner keeps them out of Shabbat and Yom Tov. */
export default function FamilyPurityReminders() {
  const { t } = useTranslation();
  const rules = useFamilyPurity((s) => s.reminders);
  const location = useSettings((s) => s.location);
  return (
    <PrivateScreen testID="fp-reminders">
      <Line>{t('fp.reminders.intro')}</Line>
      {!location ? <Line testID="fp-reminders-location">{t('fp.reminders.needLocation')}</Line> : null}
      {rules.map((r) => (
        <ReminderRow key={r.id} rule={r} />
      ))}
      <Line muted>{t('fp.reminders.lockScreen')}</Line>
    </PrivateScreen>
  );
}
