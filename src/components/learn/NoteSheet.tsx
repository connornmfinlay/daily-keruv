import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Switch, Text, TextInput, View } from 'react-native';

import type { Audience, HighlightColor } from '../../lib/highlights';
import { NO_AUDIENCE, normalizeAudience } from '../../lib/sharedNotes';
import type { Friend } from '../../services/friends';
import { useSettings } from '../../state/settings';
import { usePartnerName, withPartnerName } from '../partnerName';
import { audienceSummary } from '../sharedNoteHighlights';
import { HIGHLIGHT_COLORS, highlightSwatch } from '../../theme/highlightColors';
import { useTheme } from '../../theme/ThemeProvider';

type Props = {
  quote: string;
  initialNote?: string;
  initialColor: HighlightColor;
  /** Offer sharing at all: the user is paired or has friends. */
  canShare?: boolean;
  /** Only when paired: offer "Partner". */
  canPartner?: boolean;
  /** Friends to share with (all of them, or chosen ones). */
  friends?: readonly Friend[];
  initialAudience?: Audience;
  /** The quote is too long to share: the switch is replaced by a short explanation. */
  shareTooLong?: boolean;
  onSave: (changes: { note: string; color: HighlightColor; audience: Audience }) => void;
  onCancel: () => void;
  /** Only for an existing highlight. */
  onDelete?: () => void;
};

/**
 * Bottom sheet for a highlight: the quote, its colour and an optional note. Mount it only
 * while open (with a key per highlight) so its fields start from the given values.
 */
export function NoteSheet({
  quote, initialNote, initialColor, canShare, canPartner, friends = [], initialAudience, shareTooLong, onSave,
  onCancel, onDelete,
}: Props) {
  const { theme, scheme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const [note, setNote] = useState(initialNote ?? '');
  const [color, setColor] = useState<HighlightColor>(initialColor);
  const [audience, setAudience] = useState<Audience>(initialAudience ?? NO_AUDIENCE);
  const [choosing, setChoosing] = useState((initialAudience?.friendIds.length ?? 0) > 0);
  const partnerName = usePartnerName();
  const toggleFriend = (id: string) =>
    setAudience((a) => ({
      ...a,
      friendIds: a.friendIds.includes(id) ? a.friendIds.filter((x) => x !== id) : [...a.friendIds, id],
    }));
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
            <View style={{ gap: spacing.xs }}>
              <Text accessibilityRole="header" style={[{ color: colors.text, fontSize: font.md }, dir]}>
                {t('highlights.share')}
              </Text>
              <Text testID="note-share-hint" style={[{ color: colors.textMuted, fontSize: font.sm }, dir]}>
                {t('highlights.shareHint')}
              </Text>
              {canPartner ? (
                <ShareRow
                  testID="note-share-partner"
                  label={t('highlights.sharePartner')}
                  value={audience.partner}
                  onChange={(partner) => setAudience((a) => ({ ...a, partner }))}
                />
              ) : null}
              {friends.length > 0 ? (
                <>
                  <ShareRow
                    testID="note-share-friends"
                    label={t('highlights.shareAllFriends')}
                    value={audience.allFriends}
                    onChange={(allFriends) => setAudience((a) => ({ ...a, allFriends }))}
                  />
                  {!audience.allFriends ? (
                    <Pressable
                      testID="note-share-choose"
                      accessibilityRole="button"
                      accessibilityState={{ expanded: choosing }}
                      onPress={() => setChoosing((c) => !c)}
                      hitSlop={6}
                    >
                      <Text style={[{ color: colors.primary, fontSize: font.md }, dir]}>
                        {choosing ? t('highlights.shareChooseHide') : t('highlights.shareChoose')}
                      </Text>
                    </Pressable>
                  ) : null}
                  {choosing && !audience.allFriends
                    ? friends.map((f) => {
                        const on = audience.friendIds.includes(f.id);
                        return (
                          <Pressable
                            key={f.id}
                            testID={`note-friend-${f.id}`}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: on }}
                            accessibilityLabel={f.name || t('highlights.shareWhoFriend')}
                            onPress={() => toggleFriend(f.id)}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs }}
                          >
                            <Text style={{ color: colors.primary, fontSize: font.lg }}>{on ? '☑' : '☐'}</Text>
                            <Text style={[{ color: colors.text, fontSize: font.md }, dir]}>
                              {f.name || t('highlights.shareWhoFriend')}
                            </Text>
                          </Pressable>
                        );
                      })
                    : null}
                </>
              ) : null}
              <Text testID="note-share-summary" style={[{ color: colors.textMuted, fontSize: font.sm }, dir]}>
                {audienceSummary(t, { ...audience, partner: canPartner ? audience.partner : !!initialAudience?.partner }, partnerName, friends)}
              </Text>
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
              onPress={() => onSave({
                note: note.trim(),
                color,
                // Not offered (unpaired, no friends, too long): keep what it had.
                audience: canShare && !shareTooLong
                  ? normalizeAudience({ ...audience, partner: canPartner ? audience.partner : !!initialAudience?.partner })
                  : (initialAudience ?? NO_AUDIENCE),
              })}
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

function ShareRow({ testID, label, value, onChange }: {
  testID: string; label: string; value: boolean; onChange: (v: boolean) => void;
}) {
  const { theme } = useTheme();
  const he = useSettings((s) => s.language) === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: he ? 'right' : 'left' } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
      <Text style={[{ flex: 1, color: theme.colors.text, fontSize: theme.font.md }, dir]}>{label}</Text>
      <Switch testID={testID} accessibilityLabel={label} value={value} onValueChange={onChange} />
    </View>
  );
}

/** Read-only sheet for a note someone shared with me: the quote and their note, nothing to edit. */
export function PartnerNoteSheet({ quote, note, name, kind, onClose }: {
  quote: string; note?: string; name?: string | null; kind?: 'partner' | 'friend'; onClose: () => void;
}) {
  const { theme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const partnerName = usePartnerName();
  const he = useSettings((s) => s.language) === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: he ? 'right' : 'left' } as const;
  const title = kind === 'friend' && !name ? t('highlights.friendNote') : withPartnerName(t, 'highlights.partnerNote', name ?? partnerName);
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
            {title}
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
