import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, TextInput, View } from 'react-native';

import { promptKeyFor, type JournalKind } from '../lib/journal';
import { useJournal } from '../state/journal';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';

type Props = { kind: JournalKind; refId: string; day: string };

/**
 * An optional one-line reflection shown after a mitzvah or Kavanah lesson. Skipping is
 * always fine: it costs no XP and no streak, and writing earns none either.
 */
export function JournalPrompt({ kind, refId, day }: Props) {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const add = useJournal((s) => s.add);
  const [text, setText] = useState('');
  const [state, setState] = useState<'open' | 'saved' | 'skipped'>('open');
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  if (state === 'skipped') return null;
  if (state === 'saved') {
    return (
      <Text testID="journal-saved" style={[{ color: colors.success, fontSize: theme.font.sm }, dir]}>
        {t('journal.saved')}
      </Text>
    );
  }

  const canSave = text.trim().length > 0;
  return (
    <View
      testID="journal-prompt"
      style={{
        gap: theme.spacing.sm,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.md,
        backgroundColor: colors.surfaceAlt,
        padding: theme.spacing.md,
        alignSelf: 'stretch',
      }}
    >
      <Text style={[{ color: colors.text, fontSize: theme.font.md, fontWeight: '600' }, dir]}>
        {t(promptKeyFor(day))}
      </Text>
      <Text style={[{ color: colors.textMuted, fontSize: theme.font.sm }, dir]}>{t('journal.optional')}</Text>
      <TextInput
        testID="journal-input"
        accessibilityLabel={t(promptKeyFor(day))}
        value={text}
        onChangeText={setText}
        placeholder={t('journal.placeholder')}
        placeholderTextColor={colors.textMuted}
        maxLength={280}
        style={[
          dir,
          {
            color: colors.text,
            fontSize: theme.font.md,
            backgroundColor: colors.background,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: theme.radius.sm,
            paddingHorizontal: theme.spacing.sm,
            paddingVertical: theme.spacing.xs,
          },
        ]}
      />
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <Pressable
          testID="journal-save"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
          disabled={!canSave}
          onPress={() => {
            if (add({ date: day, kind, refId, text })) setState('saved');
          }}
          style={{
            backgroundColor: canSave ? colors.primary : colors.border,
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.xs,
          }}
        >
          <Text style={{ color: colors.primaryText, fontSize: theme.font.sm, fontWeight: '600' }}>
            {t('journal.save')}
          </Text>
        </Pressable>
        <Pressable
          testID="journal-skip"
          accessibilityRole="button"
          onPress={() => setState('skipped')}
          style={{ paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs }}
        >
          <Text style={{ color: colors.textMuted, fontSize: theme.font.sm, fontWeight: '600' }}>
            {t('journal.skip')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
