import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ProgressRing } from '../../src/components/kavanah/ProgressRing';
import { TANAKH_SECTIONS, type TanakhSection } from '../../src/content/tanakh';
import { bookProgress, booksInSection, sectionOf } from '../../src/lib/tanakh';
import { useSettings } from '../../src/state/settings';
import { useTanakh } from '../../src/state/tanakh';
import { useTheme } from '../../src/theme/ThemeProvider';

/** Browse the Tanakh: Torah / Nevi'im / Ketuvim, each book with its chapters-read ring. */
export default function TanakhScreen() {
  const { theme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const read = useTanakh((s) => s.read);
  const last = useTanakh((s) => s.last);
  const [section, setSection] = useState<TanakhSection>(() => (last && sectionOf(last.book)) || 'torah');
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  return (
    <View testID="tanakh-screen" style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          margin: spacing.md,
          marginBottom: 0,
          padding: 3,
          borderRadius: radius.pill,
          backgroundColor: colors.surfaceAlt,
        }}
      >
        {TANAKH_SECTIONS.map((id) => {
          const on = id === section;
          return (
            <Pressable
              key={id}
              testID={`tanakh-switch-${id}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setSection(id)}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: spacing.sm,
                borderRadius: radius.pill,
                backgroundColor: on ? colors.surface : 'transparent',
              }}
            >
              <Text style={{ color: on ? colors.primary : colors.textMuted, fontSize: font.md, fontWeight: '600' }}>
                {t(`tanakh.sections.${id}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}>
        {booksInSection(section).map((book) => {
          const fraction = bookProgress(read, book.title);
          const count = read[book.title]?.length ?? 0;
          return (
            <Pressable
              key={book.title}
              testID={`tanakh-book-${book.title}`}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/tanakh/[book]', params: { book: book.title } })}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                padding: spacing.sm,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
              }}
            >
              <ProgressRing fraction={fraction} size={48} stroke={5} testID={`tanakh-ring-${book.title}`}>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>{Math.floor(fraction * 100)}%</Text>
              </ProgressRing>
              <View style={{ flex: 1 }}>
                <Text style={[{ color: colors.text, fontSize: font.md, fontWeight: '600' }, dir]}>
                  {he ? book.he : book.title}
                </Text>
                <Text style={[{ color: colors.textMuted, fontSize: font.sm }, dir]}>
                  {t('tanakh.chaptersRead', { read: count, total: book.chapters })}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
