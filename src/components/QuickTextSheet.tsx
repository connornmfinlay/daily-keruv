import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
  LAYOUT_CHOICES,
  layoutFor,
  type InstructionsMode,
  type ReaderContext,
} from '../lib/textStyle';
import { useTextStyle } from '../state/textStyle';
import { useTheme } from '../theme/ThemeProvider';
import { Segmented, StepButton, ToggleRow, type Option } from './FormControls';

type Props = { context: ReaderContext; onClose: () => void };

/**
 * A compact bottom sheet for the reader it was opened from: that reader's layout, nikud and text
 * size, and in the siddur the instructions mode and kavanah notes. Changes apply live; everything
 * else is under "More text settings".
 */
export function QuickTextSheet({ context, onClose }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const s = useTextStyle();
  const insets = useSafeAreaInsets();
  const current = layoutFor(s, context);
  const choices = LAYOUT_CHOICES.filter((v) => v !== 'heEnInstructions' || context === 'siddur');
  const { colors, spacing, radius, font } = theme;
  const instructionModes: Option<InstructionsMode>[] = (['full', 'basic'] as const).map((v) => ({
    value: v,
    label: t(`textStyle.instructions.${v}`),
  }));
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable
        testID="quick-text-backdrop"
        accessibilityLabel={t('quickText.close')}
        onPress={onClose}
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}
      >
        <Pressable
          testID="quick-text-sheet"
          accessibilityViewIsModal
          onPress={() => {}}
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            padding: spacing.md,
            paddingBottom: spacing.md + insets.bottom,
            gap: spacing.md,
          }}
        >
          <Text accessibilityRole="header" style={{ color: colors.text, fontSize: font.lg, fontWeight: '700' }}>
            {t('quickText.title')}
          </Text>
          <View accessibilityRole="radiogroup" style={{ gap: spacing.xs }}>
            {choices.map((v) => {
              const selected = v === current;
              return (
                <Pressable
                  key={v}
                  testID={`quick-layout-${v}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => s.setLayout(context, v)}
                  style={{
                    padding: spacing.sm,
                    borderRadius: radius.md,
                    borderWidth: 1,
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? colors.surfaceAlt : colors.surface,
                  }}
                >
                  <Text style={{ color: colors.text, fontSize: font.md, fontWeight: selected ? '700' : '400' }}>
                    {t(`textStyle.layout.${v}`)}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: font.sm }}>{t(`quickText.preview.${v}`)}</Text>
                </Pressable>
              );
            })}
          </View>
          <ToggleRow label={t('textStyle.nikud')} testID="quick-nikud" value={s.nikud} onValueChange={s.setNikud} />
          {context === 'siddur' ? (
            <>
              <View style={{ gap: spacing.xs }}>
                <Text style={{ color: colors.text, fontSize: font.md }}>{t('textStyle.instructions.label')}</Text>
                <Segmented
                  testID="quick-instructions"
                  options={instructionModes}
                  value={s.instructions}
                  onChange={s.setInstructions}
                />
              </View>
              <ToggleRow
                label={t('textStyle.kavanahNotes')}
                testID="quick-kavanah-notes"
                value={s.kavanahNotes}
                onValueChange={s.setKavanahNotes}
              />
              <ToggleRow
                label={t('textStyle.actionMarkers')}
                testID="quick-action-markers"
                value={s.actionMarkers}
                onValueChange={s.setActionMarkers}
              />
            </>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <StepButton
              testID="quick-font-smaller"
              label={t('textStyle.fontSize.smaller')}
              symbol="−"
              disabled={s.fontScale <= FONT_SCALE_MIN}
              onPress={() => s.setFontScale(s.fontScale - FONT_SCALE_STEP)}
            />
            <Text style={{ color: colors.text, fontSize: font.md }}>
              {t('textStyle.fontSize.value', { percent: Math.round(s.fontScale * 100) })}
            </Text>
            <StepButton
              testID="quick-font-larger"
              label={t('textStyle.fontSize.larger')}
              symbol="+"
              disabled={s.fontScale >= FONT_SCALE_MAX}
              onPress={() => s.setFontScale(s.fontScale + FONT_SCALE_STEP)}
            />
          </View>
          <Pressable
            testID="quick-more"
            accessibilityRole="link"
            onPress={() => {
              onClose();
              router.push('/text-style');
            }}
          >
            <Text style={{ color: colors.primary, fontSize: font.md, fontWeight: '600' }}>{t('quickText.more')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
