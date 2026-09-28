import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { SiddurDownloadState } from '../../state/siddur';
import { useTheme } from '../../theme/ThemeProvider';

type Props = SiddurDownloadState & { retry: () => Promise<void> };

/** Siddur download status, progress bar and a download / retry button. */
export function DownloadBanner({ status, progress, lastError, retry }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, font, radius } = theme;
  const downloading = status === 'downloading';

  let message: string;
  if (downloading) message = t('siddur.download.progress', progress);
  else if (lastError === 'rest') message = t('siddur.download.rest');
  else if (lastError) message = t('siddur.download.error');
  else message = t(`siddur.download.${status}`);

  const fraction = progress.total ? Math.min(1, progress.done / progress.total) : 0;
  const showButton = !downloading && (status !== 'complete' || !!lastError) && lastError !== 'rest';

  return (
    <View
      testID="siddur-download"
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.md,
        padding: spacing.md,
        gap: spacing.sm,
      }}
    >
      <Text testID="siddur-download-status" style={{ color: colors.textMuted, fontSize: font.sm }}>
        {message}
      </Text>
      {downloading || status === 'partial' ? (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: progress.total, now: progress.done }}
          style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt }}
        >
          <View
            style={{
              width: `${Math.round(fraction * 100)}%`,
              height: 6,
              borderRadius: radius.pill,
              backgroundColor: colors.primary,
            }}
          />
        </View>
      ) : null}
      {showButton ? (
        <Pressable
          testID="siddur-download-button"
          accessibilityRole="button"
          onPress={() => void retry()}
          style={{
            alignSelf: 'flex-start',
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.md,
            borderRadius: radius.pill,
            backgroundColor: colors.primary,
          }}
        >
          <Text style={{ color: colors.primaryText, fontSize: font.md, fontWeight: '600' }}>
            {status === 'none' ? t('siddur.download.button') : t('siddur.download.retry')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
