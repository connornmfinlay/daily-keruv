import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { SiddurDownloadState } from '../../state/siddur';
import { useTheme } from '../../theme/ThemeProvider';

type Props = SiddurDownloadState & { retry: () => Promise<void> };

/** Siddur download status: a titled card with a progress bar and a download / retry button. */
export function DownloadBanner({ status, progress, lastError, failedCount, retry }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, font, radius } = theme;
  const downloading = status === 'downloading';
  const resting = lastError === 'rest';
  const failed = !downloading && !!lastError && !resting;

  let message: string;
  if (downloading) message = t('siddur.download.progressShort', progress);
  else if (resting) message = t('siddur.download.rest');
  else if (failed) {
    message = failedCount > 0 ? t('siddur.download.errorCount', { count: failedCount }) : t('siddur.download.error');
  } else message = t(`siddur.download.${status}`);

  const fraction = progress.total ? Math.min(1, progress.done / progress.total) : 0;
  const percent = Math.round(fraction * 100);
  const showBar = downloading || status === 'partial';
  const showButton = !downloading && (status !== 'complete' || failed) && !resting;
  // Gold for a gentle "almost there" note; never the alarming red for a partial download.
  const accent = failed ? colors.accent : colors.primary;

  return (
    <View
      testID="siddur-download"
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderStartColor: accent,
        borderStartWidth: 4,
        borderRadius: radius.md,
        padding: spacing.md,
        gap: spacing.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text
          accessibilityRole="header"
          style={{ color: colors.text, fontSize: font.md, fontWeight: '700' }}
        >
          {t('siddur.download.title')}
        </Text>
        {showBar ? (
          <Text style={{ color: accent, fontSize: font.sm, fontWeight: '700' }}>{percent}%</Text>
        ) : null}
      </View>
      <Text
        testID="siddur-download-status"
        style={{ color: colors.textMuted, fontSize: font.sm, lineHeight: font.sm * 1.5 }}
      >
        {message}
      </Text>
      {showBar ? (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: progress.total, now: progress.done }}
          style={{
            height: 8,
            borderRadius: radius.pill,
            backgroundColor: colors.surfaceAlt,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              width: `${percent}%`,
              height: 8,
              borderRadius: radius.pill,
              backgroundColor: accent,
            }}
          />
        </View>
      ) : null}
      {showButton ? (
        <Pressable
          testID="siddur-download-button"
          accessibilityRole="button"
          onPress={() => void retry()}
          style={({ pressed }) => ({
            alignSelf: 'flex-start',
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.lg,
            borderRadius: radius.pill,
            backgroundColor: colors.primary,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text style={{ color: colors.primaryText, fontSize: font.md, fontWeight: '600' }}>
            {status === 'none' ? t('siddur.download.button') : t('siddur.download.retry')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
