import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { getNextPrayer } from '../../lib/calendar';
import { visibleServices } from '../../lib/siddur';
import { useSettings } from '../../state/settings';
import { useSiddurDownload } from '../../state/siddur';
import { useTheme } from '../../theme/ThemeProvider';
import { DownloadBanner } from './DownloadBanner';

/** The siddur's services, with the current (or next) prayer highlighted from today's zmanim. */
export function ServiceList({ now }: { now: Date }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, font, radius } = theme;
  const location = useSettings((s) => s.location);
  const download = useSiddurDownload();

  const next = location ? getNextPrayer(now, location) : null;
  const isNow = !!next && next.startsAt.getTime() <= now.getTime();

  return (
    <ScrollView
      testID="siddur-services"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
    >
      <Text style={{ color: colors.textMuted, fontSize: font.md }}>{t('siddur.intro')}</Text>
      {download.status !== 'complete' || download.lastError ? (
        <DownloadBanner {...download} />
      ) : null}
      {visibleServices(now, location).map((id) => {
        const highlighted = next?.prayer === id;
        return (
          <Link key={id} href={{ pathname: '/siddur/[service]', params: { service: id } }} asChild>
            <Pressable
              testID={`service-${id}`}
              accessibilityRole="button"
              accessibilityState={{ selected: highlighted }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: spacing.md,
                borderRadius: radius.md,
                borderWidth: highlighted ? 2 : 1,
                borderColor: highlighted ? colors.accent : colors.border,
                backgroundColor: highlighted ? colors.surfaceAlt : colors.surface,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: highlighted ? colors.primary : colors.text,
                    fontSize: font.lg,
                    fontWeight: highlighted ? '700' : '500',
                  }}
                >
                  {t(`siddur.services.${id}`)}
                </Text>
                {id === 'havdalah' ? (
                  <Text style={{ color: colors.textMuted, fontSize: font.sm }}>
                    {t('siddur.havdalahNote')}
                  </Text>
                ) : null}
              </View>
              {highlighted ? (
                <View
                  style={{
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 2,
                    borderRadius: radius.pill,
                    backgroundColor: colors.accent,
                  }}
                >
                  <Text
                    testID="service-highlight"
                    style={{ color: colors.text, fontSize: font.sm }}
                  >
                    {isNow ? t('siddur.now') : t('siddur.next')}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          </Link>
        );
      })}
      <Text
        testID="siddur-printed-note"
        style={{
          color: colors.textMuted,
          fontSize: font.sm,
          marginTop: spacing.md,
        }}
      >
        {t('siddur.printedNote')}
      </Text>
    </ScrollView>
  );
}
