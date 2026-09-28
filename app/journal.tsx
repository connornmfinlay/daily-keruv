import { useState } from 'react';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, Share, Text, TextInput, View } from 'react-native';

import { Button } from '../src/components/FormControls';
import {
  entryTitle,
  exportText,
  formatJournalDay,
  groupByDate,
  resurfaced,
  type JournalEntry,
} from '../src/lib/journal';
import { civilDay } from '../src/lib/time';
import { useJournal } from '../src/state/journal';
import { useSettings } from '../src/state/settings';
import { useTheme } from '../src/theme/ThemeProvider';

export default function JournalScreen() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const entries = useJournal((s) => s.entries);
  const remove = useJournal((s) => s.remove);
  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  const today = civilDay(new Date(), timeZone);
  const back = resurfaced(entries, today);
  const kindLabel = (kind: JournalEntry['kind']) => t(`journal.kind.${kind}`);

  const confirmDelete = (id: string) =>
    Alert.alert(t('journal.deleteTitle'), t('journal.deleteBody'), [
      { text: t('journal.cancel'), style: 'cancel' },
      { text: t('journal.delete'), style: 'destructive', onPress: () => remove(id) },
    ]);

  const share = () =>
    Share.share({ message: exportText(entries, { title: t('journal.exportTitle'), kindLabel, lang }) }).catch(
      () => {},
    );

  const resurfacedBlock = (label: string, list: JournalEntry[], testID: string) =>
    list.length === 0 ? null : (
      <View
        testID={testID}
        style={{
          gap: theme.spacing.xs,
          padding: theme.spacing.md,
          borderRadius: theme.radius.md,
          backgroundColor: colors.surfaceAlt,
          borderColor: colors.border,
          borderWidth: 1,
        }}
      >
        <Text style={[{ color: colors.accent, fontSize: theme.font.sm, fontWeight: '700' }, dir]}>{label}</Text>
        {list.map((e) => (
          <View key={e.id}>
            <EntryTitle entry={e} testID={`journal-resurfaced-title-${e.id}`} />
            <Text style={[{ color: colors.text, fontSize: theme.font.md }, dir]}>{e.text}</Text>
          </View>
        ))}
      </View>
    );

  return (
    <ScrollView
      testID="journal-screen"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[{ color: colors.textMuted, fontSize: theme.font.sm }, dir]}>{t('journal.privacy')}</Text>
      {resurfacedBlock(t('journal.monthAgo'), back.lastMonth, 'journal-month-ago')}
      {resurfacedBlock(t('journal.yearAgo'), back.lastYear, 'journal-year-ago')}

      {entries.length === 0 ? (
        <Text testID="journal-empty" style={[{ color: colors.text, fontSize: theme.font.md }, dir]}>
          {t('journal.empty')}
        </Text>
      ) : (
        groupByDate(entries).map((group) => (
          <View key={group.date} style={{ gap: theme.spacing.sm }}>
            <Text
              accessibilityRole="header"
              style={[{ color: colors.accent, fontSize: theme.font.md, fontWeight: '700' }, dir]}
            >
              {formatJournalDay(group.date, lang)}
            </Text>
            {group.entries.map((e) => (
              <EntryRow key={e.id} entry={e} onDelete={() => confirmDelete(e.id)} />
            ))}
          </View>
        ))
      )}

      {entries.length > 0 ? <Button testID="journal-export" label={t('journal.export')} onPress={share} /> : null}
    </ScrollView>
  );
}

/** What the entry is about (resolved now, in the current language); tapping opens it. */
function EntryTitle({ entry, testID }: { entry: JournalEntry; testID: string }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const title = entryTitle(entry, lang);
  const dir = { writingDirection: lang === 'he' ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const kind = t(`journal.kind.${entry.kind}`);
  if (!title) {
    return <Text style={[{ color: theme.colors.textMuted, fontSize: theme.font.sm }, dir]}>{kind}</Text>;
  }
  const open = () =>
    entry.kind === 'mitzvah'
      ? router.push({ pathname: '/mitzvah/[id]', params: { id: entry.refId } })
      : router.push({ pathname: '/kavanah/[lessonId]', params: { lessonId: entry.refId } });
  return (
    <Text
      testID={testID}
      accessibilityRole="link"
      onPress={open}
      style={[
        { color: theme.colors.primary, fontSize: theme.font.sm, fontWeight: '600', paddingVertical: theme.spacing.xs },
        dir,
      ]}
    >
      {kind}: {title}
    </Text>
  );
}

function EntryRow({ entry, onDelete }: { entry: JournalEntry; onDelete: () => void }) {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const update = useJournal((s) => s.update);
  const [draft, setDraft] = useState<string | null>(null);
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const link = (label: string, testID: string, onPress: () => void, color = colors.primary) => (
    <Text
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={{ color, fontSize: theme.font.sm, fontWeight: '600', paddingVertical: theme.spacing.xs }}
    >
      {label}
    </Text>
  );

  return (
    <View
      testID={`journal-entry-${entry.id}`}
      style={{
        gap: theme.spacing.xs,
        padding: theme.spacing.md,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
      }}
    >
      <EntryTitle entry={entry} testID={`journal-title-${entry.id}`} />
      {draft === null ? (
        <>
          <Text style={[{ color: colors.text, fontSize: theme.font.md, lineHeight: 24 }, dir]}>{entry.text}</Text>
          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            {link(t('journal.edit'), `journal-edit-${entry.id}`, () => setDraft(entry.text))}
            {link(t('journal.delete'), `journal-delete-${entry.id}`, onDelete, colors.danger)}
          </View>
        </>
      ) : (
        <>
          <TextInput
            testID={`journal-edit-input-${entry.id}`}
            accessibilityLabel={t('journal.edit')}
            multiline
            value={draft}
            onChangeText={setDraft}
            style={[
              dir,
              {
                color: colors.text,
                fontSize: theme.font.md,
                backgroundColor: colors.background,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: theme.radius.sm,
                padding: theme.spacing.sm,
              },
            ]}
          />
          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            {link(t('journal.save'), `journal-save-${entry.id}`, () => {
              update(entry.id, draft);
              setDraft(null);
            })}
            {link(t('journal.cancel'), `journal-cancel-${entry.id}`, () => setDraft(null), colors.textMuted)}
          </View>
        </>
      )}
    </View>
  );
}
