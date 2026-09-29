import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, Switch, Text, TextInput, View } from 'react-native';

import { Button, Segmented, type Option } from '../src/components/FormControls';
import type { RefuahEntry, RefuahGender } from '../src/lib/refuah';
import { useRefuahNames } from '../src/state/refuahNames';
import { useSettings } from '../src/state/settings';
import { useTheme } from '../src/theme/ThemeProvider';

type Draft = { id: string | null; name: string; parentName: string; gender: RefuahGender };

const blank = (): Draft => ({ id: null, name: '', parentName: '', gender: 'm' });
const HEBREW = /[֐-׿]/;

/** The user's private list of names for the Healing blessing (on this device only). */
export default function RefuahNamesScreen() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const entries = useRefuahNames((s) => s.entries);
  const { add, update, remove, toggleActive } = useRefuahNames.getState();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dir = { writingDirection: lang === 'he' ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const muted = { color: colors.textMuted, fontSize: theme.font.sm, ...dir };
  const text = { color: colors.text, fontSize: theme.font.md, ...dir };
  const card = {
    gap: theme.spacing.xs,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  } as const;

  const genders: Option<RefuahGender>[] = [
    { value: 'm', label: t('refuah.male') },
    { value: 'f', label: t('refuah.female') },
  ];

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim()) return setError(t('refuah.nameRequired'));
    const entry = { name: draft.name, parentName: draft.parentName, gender: draft.gender };
    if (draft.id) update(draft.id, entry);
    else add(entry);
    setDraft(null);
    setError(null);
  };

  const confirmDelete = (id: string) =>
    Alert.alert(t('refuah.deleteTitle'), t('refuah.deleteBody'), [
      { text: t('refuah.cancel'), style: 'cancel' },
      { text: t('refuah.delete'), style: 'destructive', onPress: () => remove(id) },
    ]);

  const link = (label: string, testID: string, onPress: () => void, color = colors.primary) => (
    <Text
      key={testID}
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={{ color, fontSize: theme.font.sm, fontWeight: '600', paddingVertical: theme.spacing.xs }}
    >
      {label}
    </Text>
  );

  // Hebrew names are typed right to left.
  const field = (label: string, testID: string, value: string, onChangeText: (v: string) => void) => (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={muted}>{label}</Text>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        style={{
          color: colors.text,
          backgroundColor: colors.background,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: theme.radius.sm,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
          fontSize: theme.font.md,
          textAlign: HEBREW.test(value) || (!value && lang === 'he') ? 'right' : 'left',
          writingDirection: HEBREW.test(value) ? 'rtl' : 'ltr',
        }}
      />
    </View>
  );

  const nameLine = (e: RefuahEntry) =>
    e.parentName ? `${e.name} ${e.gender === 'f' ? 'בת' : 'בן'} ${e.parentName}` : e.name;

  return (
    <ScrollView
      testID="refuah-screen"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={text}>{t('refuah.intro')}</Text>
      <Text style={muted}>{t('refuah.explainer')}</Text>
      <Text style={muted}>{t('refuah.privacy')}</Text>

      {entries.length === 0 && !draft ? (
        <Text testID="refuah-empty" style={text}>
          {t('refuah.empty')}
        </Text>
      ) : null}

      {entries.map((e) => (
        <View key={e.id} testID={`refuah-entry-${e.id}`} style={card}>
          <Text style={[text, { fontWeight: '700', writingDirection: 'rtl', textAlign: 'right' }]}>{nameLine(e)}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md }}>
            <Text style={[{ flex: 1 }, text]}>{t('refuah.active')}</Text>
            <Switch
              testID={`refuah-active-${e.id}`}
              accessibilityLabel={t('refuah.active')}
              value={e.active}
              onValueChange={() => toggleActive(e.id)}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            {link(t('refuah.edit'), `refuah-edit-${e.id}`, () => {
              setDraft({ id: e.id, name: e.name, parentName: e.parentName, gender: e.gender });
              setError(null);
            })}
            {link(t('refuah.delete'), `refuah-delete-${e.id}`, () => confirmDelete(e.id), colors.danger)}
          </View>
        </View>
      ))}

      {draft ? (
        <View testID="refuah-form" style={[card, { gap: theme.spacing.sm }]}>
          {field(t('refuah.name'), 'refuah-name', draft.name, (name) => setDraft({ ...draft, name }))}
          {field(t('refuah.parentName'), 'refuah-parent', draft.parentName, (parentName) =>
            setDraft({ ...draft, parentName }),
          )}
          <Text style={muted}>{t('refuah.gender')}</Text>
          <Segmented
            testID="refuah-gender"
            options={genders}
            value={draft.gender}
            onChange={(gender) => setDraft({ ...draft, gender })}
          />
          {error ? (
            <Text testID="refuah-error" style={[text, { color: colors.danger }]}>
              {error}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            {link(t('refuah.save'), 'refuah-save', save)}
            {link(
              t('refuah.cancel'),
              'refuah-cancel',
              () => {
                setDraft(null);
                setError(null);
              },
              colors.textMuted,
            )}
          </View>
        </View>
      ) : (
        <Button
          testID="refuah-add"
          label={t('refuah.add')}
          primary
          onPress={() => {
            setDraft(blank());
            setError(null);
          }}
        />
      )}
    </ScrollView>
  );
}
