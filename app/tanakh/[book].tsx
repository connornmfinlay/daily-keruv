import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ProgressRing } from '../../src/components/kavanah/ProgressRing';
import { bookProgress, findTanakhBook, numberLabel } from '../../src/lib/tanakh';
import { useSettings } from '../../src/state/settings';
import { useTanakh } from '../../src/state/tanakh';
import { useTheme } from '../../src/theme/ThemeProvider';

/** `/tanakh/<Sefaria title>`: a grid of the book's chapters, read chapters marked. */
export default function TanakhBookScreen() {
  const { book: param } = useLocalSearchParams<{ book: string }>();
  const { theme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const read = useTanakh((s) => s.read);
  const book = findTanakhBook(String(param ?? ''));

  if (!book) {
    return (
      <View style={{ flex: 1, padding: spacing.md, backgroundColor: colors.background }}>
        <Text style={{ color: colors.text, fontSize: font.md }}>{t('learn.notFound')}</Text>
      </View>
    );
  }
  const done = new Set(read[book.title] ?? []);
  const fraction = bookProgress(read, book.title);
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  return (
    <ScrollView
      testID="tanakh-book-screen"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
    >
      <Stack.Screen options={{ title: he ? book.he : book.title }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <ProgressRing fraction={fraction} size={56} stroke={6} testID="tanakh-book-ring">
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{Math.floor(fraction * 100)}%</Text>
        </ProgressRing>
        <Text style={[{ flex: 1, color: colors.textMuted, fontSize: font.md }, dir]}>
          {t('tanakh.chaptersRead', { read: done.size, total: book.chapters })}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {Array.from({ length: book.chapters }, (_, i) => {
          const n = i + 1;
          const isRead = done.has(n);
          return (
            <Pressable
              key={n}
              testID={`tanakh-chapter-${n}`}
              accessibilityRole="button"
              accessibilityLabel={t(isRead ? 'tanakh.readA11y' : 'tanakh.chapterA11y', { n })}
              accessibilityState={{ checked: isRead }}
              onPress={() =>
                router.push({ pathname: '/tanakh/[book]/[chapter]', params: { book: book.title, chapter: String(n) } })
              }
              style={{
                width: 52,
                height: 52,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: isRead ? colors.primary : colors.border,
                backgroundColor: isRead ? colors.primary : colors.surface,
              }}
            >
              <Text style={{ color: isRead ? colors.primaryText : colors.text, fontSize: font.md, fontWeight: '600' }}>
                {numberLabel(n, he)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
