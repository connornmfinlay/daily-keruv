import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';

import type { HighlightColor } from '../../lib/highlights';
import { useSettings } from '../../state/settings';
import { HIGHLIGHT_COLORS, highlightSwatch } from '../../theme/highlightColors';
import { useTheme } from '../../theme/ThemeProvider';

type Props = {
  quote: string;
  initialNote?: string;
  initialColor: HighlightColor;
  onSave: (changes: { note: string; color: HighlightColor }) => void;
  onCancel: () => void;
  /** Only for an existing highlight. */
  onDelete?: () => void;
};

/**
 * Bottom sheet for a highlight: the quote, its colour and an optional note. Mount it only
 * while open (with a key per highlight) so its fields start from the given values.
 */
export function NoteSheet({ quote, initialNote, initialColor, onSave, onCancel, onDelete }: Props) {
  const { theme, scheme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const [note, setNote] = useState(initialNote ?? '');
  const [color, setColor] = useState<HighlightColor>(initialColor);
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: he ? 'right' : 'left' } as const;

  return (
    <Modal transparent animationType="slide" visible onRequestClose={onCancel}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' }}
      >
        <Pressable style={{ flex: 1 }} onPress={onCancel} accessibilityLabel={t('highlights.cancel')} />
        <View
          testID="note-sheet"
          accessibilityLabel={t('highlights.sheetTitle')}
          style={{
            gap: spacing.sm,
            padding: spacing.md,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            backgroundColor: colors.surface,
          }}
        >
          <Text accessibilityRole="header" style={[{ color: colors.text, fontSize: font.lg, fontWeight: '700' }, dir]}>
            {t('highlights.sheetTitle')}
          </Text>
          <Text testID="note-sheet-quote" numberOfLines={3} style={{ color: colors.textMuted, fontSize: font.md, textAlign: 'auto' }}>
            {quote}
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {HIGHLIGHT_COLORS.map((c) => (
              <Pressable
                key={c}
                testID={`note-color-${c}`}
                accessibilityRole="radio"
                accessibilityState={{ selected: c === color }}
                accessibilityLabel={t(`highlights.color.${c}`)}
                onPress={() => setColor(c)}
                hitSlop={6}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: highlightSwatch(c, scheme),
                  borderWidth: c === color ? 3 : 0,
                  borderColor: colors.text,
                }}
              />
            ))}
          </View>
          <TextInput
            testID="note-input"
            accessibilityLabel={t('highlights.noteLabel')}
            placeholder={t('highlights.notePlaceholder')}
            placeholderTextColor={colors.textMuted}
            multiline
            value={note}
            onChangeText={setNote}
            style={[
              {
                minHeight: 96,
                padding: spacing.sm,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                color: colors.text,
                fontSize: font.md,
                textAlignVertical: 'top',
              },
              dir,
            ]}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            {onDelete ? (
              <Pressable testID="note-delete" accessibilityRole="button" onPress={onDelete} hitSlop={6}>
                <Text style={{ color: colors.danger, fontSize: font.md }}>{t('highlights.delete')}</Text>
              </Pressable>
            ) : null}
            <View style={{ flex: 1 }} />
            <Pressable testID="note-cancel" accessibilityRole="button" onPress={onCancel} hitSlop={6}>
              <Text style={{ color: colors.textMuted, fontSize: font.md }}>{t('highlights.cancel')}</Text>
            </Pressable>
            <Pressable
              testID="note-save"
              accessibilityRole="button"
              onPress={() => onSave({ note: note.trim(), color })}
              style={{ paddingVertical: spacing.xs, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.primary }}
            >
              <Text style={{ color: colors.primaryText, fontSize: font.md, fontWeight: '700' }}>{t('highlights.save')}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
