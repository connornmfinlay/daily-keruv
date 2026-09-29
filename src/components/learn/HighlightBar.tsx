import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { HighlightColor } from '../../lib/highlights';
import { HIGHLIGHT_COLORS, highlightSwatch } from '../../theme/highlightColors';
import { useTheme } from '../../theme/ThemeProvider';

type Props = {
  /** A hint shown above the actions (e.g. "tap the last word"). */
  hint?: string | null;
  onColor: (color: HighlightColor) => void;
  onNote: () => void;
  onCancel: () => void;
};

/** Small action bar for a word selection: colour dots, "Add note" and "Cancel". */
export function HighlightBar({ hint, onColor, onNote, onCancel }: Props) {
  const { theme, scheme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  return (
    <View
      testID="highlight-bar"
      accessibilityLabel={t('highlights.barLabel')}
      style={{
        gap: spacing.xs,
        padding: spacing.sm,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
      }}
    >
      {hint ? (
        <Text testID="highlight-hint" style={{ color: colors.textMuted, fontSize: font.sm, textAlign: 'auto' }}>
          {hint}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        {HIGHLIGHT_COLORS.map((c) => (
          <Pressable
            key={c}
            testID={`highlight-color-${c}`}
            accessibilityRole="button"
            accessibilityLabel={t('highlights.colorLabel', { color: t(`highlights.color.${c}`) })}
            onPress={() => onColor(c)}
            hitSlop={6}
            style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: highlightSwatch(c, scheme) }}
          />
        ))}
        <View style={{ flex: 1 }} />
        <Pressable testID="highlight-add-note" accessibilityRole="button" onPress={onNote} hitSlop={6}>
          <Text style={{ color: colors.primary, fontSize: font.md, fontWeight: '600' }}>{t('highlights.addNote')}</Text>
        </Pressable>
        <Pressable testID="highlight-cancel" accessibilityRole="button" onPress={onCancel} hitSlop={6}>
          <Text style={{ color: colors.textMuted, fontSize: font.md }}>{t('highlights.cancel')}</Text>
        </Pressable>
      </View>
    </View>
  );
}
