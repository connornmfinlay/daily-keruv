import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { BookReader } from '../../src/components/learn/BookReader';
import { bookUnits, findBook, PARSHA_BOOK_ID, parshaBook } from '../../src/content/books';
import { useSettings } from '../../src/state/settings';
import { useTheme } from '../../src/theme/ThemeProvider';

/** `/learn/<bookId>` reads a catalogue book; `/learn/parsha?ref=<Sefaria ref>` reads a Torah portion. */
export default function BookScreen() {
  const { bookId, ref } = useLocalSearchParams<{ bookId: string; ref?: string }>();
  const { t } = useTranslation();
  const { theme } = useTheme();
  const he = useSettings((s) => s.language) === 'he';
  const id = String(bookId ?? '');
  const parshaRef = id === PARSHA_BOOK_ID && ref ? String(ref) : null;

  const target = useMemo(() => {
    if (parshaRef) return { ...parshaBook(parshaRef), progressId: `${PARSHA_BOOK_ID}:${parshaRef}` };
    const book = findBook(id);
    return book ? { book, units: bookUnits(book), progressId: book.id } : null;
  }, [id, parshaRef]);

  if (!target) {
    return (
      <View style={{ flex: 1, padding: theme.spacing.md, backgroundColor: theme.colors.background }}>
        <Text style={{ color: theme.colors.text, fontSize: theme.font.md }}>{t('learn.notFound')}</Text>
      </View>
    );
  }
  const title = parshaRef ? t('learn.parshaTitle') : he ? target.book.titleHe : target.book.titleEn;
  return (
    <>
      <Stack.Screen options={{ title }} />
      <BookReader book={target.book} units={target.units} progressId={target.progressId} />
    </>
  );
}
