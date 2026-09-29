import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Switch, Text, TextInput, View } from 'react-native';

import type { HighlightColor } from '../../lib/highlights';
import { useSettings } from '../../state/settings';
import { usePartnerName, withPartnerName } from '../partnerName';
import { HIGHLIGHT_COLORS, highlightSwatch } from '../../theme/highlightColors';
import { useTheme } from '../../theme/ThemeProvider';

type Props = {
  quote: string;
  initialNote?: string;
  initialColor: HighlightColor;
  /** Only when paired: offer "Share with partner". */
  canShare?: boolean;
  /** The quote is too long to share: the switch is replaced by a short explanation. */
  shareTooLong?: boolean;
  initialShared?: boolean;
  onSave: (changes: { note: string; color: HighlightColor; shared: boolean }) => void;
  onCancel: () => void;
  /** Only for an existing highlight. */
  onDelete?: () => void;
};

/**
 * Bottom sheet for a highlight: the quote, its colour and an optional note. Mount it only
 * while open (with a key per highlight) so its fields start from the given values.
 */
export function NoteSheet({
  quote, initialNote, initialColor, canShare, shareTooLong, initialShared, onSave, onCancel, onDelete,
}: Props) {
  const { theme, scheme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const [note, setNote] = useState(initialNote ?? '');
  const [color, setColor] = useState<HighlightColor>(initialColor);
  const [shared, setShared] = useState(!!initialShared);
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
          {canShare && shareTooLong ? (
            <Text testID="note-share-too-long" style={[{ color: colors.textMuted, fontSize: font.sm }, dir]}>
              {t('highlights.shareTooLong')}
            </Text>
          ) : canShare ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Text style={[{ color: colors.text, fontSize: font.md }, dir]}>{t('highlights.share')}</Text>
                <Text testID="note-share-hint" style={[{ color: colors.textMuted, fontSize: font.sm }, dir]}>
                  {t('highlights.shareHint')}
                </Text>
              </View>
              <Switch
                testID="note-share"
                accessibilityLabel={t('highlights.share')}
                value={shared}
                onValueChange={setShared}
              />
            </View>
          ) : null}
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
              onPress={() => onSave({ note: note.trim(), color, shared: canShare && !shareTooLong ? shared : !!initialShared })}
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

/** Read-only sheet for a note the partner shared: the quote and their note, nothing to edit. */
export function PartnerNoteSheet({ quote, note, onClose }: { quote: string; note?: string; onClose: () => void }) {
  const { theme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const partnerName = usePartnerName();
  const he = useSettings((s) => s.language) === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: he ? 'right' : 'left' } as const;
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t('highlights.close')} />
        <View
          testID="partner-note-sheet"
          style={{
            gap: spacing.sm,
            padding: spacing.md,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            backgroundColor: colors.surface,
          }}
        >
          <Text accessibilityRole="header" style={[{ color: colors.text, fontSize: font.lg, fontWeight: '700' }, dir]}>
            {withPartnerName(t, 'highlights.partnerNote', partnerName)}
          </Text>
          <Text numberOfLines={3} style={{ color: colors.textMuted, fontSize: font.md, textAlign: 'auto' }}>
            {quote}
          </Text>
          {note ? (
            <Text testID="partner-note-text" style={{ color: colors.text, fontSize: font.md, textAlign: 'auto' }}>
              {note}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1 }} />
            <Pressable testID="partner-note-close" accessibilityRole="button" onPress={onClose} hitSlop={6}>
              <Text style={{ color: colors.primary, fontSize: font.md, fontWeight: '700' }}>{t('highlights.close')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
