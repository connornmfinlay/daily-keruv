import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { Card, CardText } from '../../src/components/Card';
import { ProgressRing } from '../../src/components/kavanah/ProgressRing';
import { bookUnits, booksFor, findBook, type Book } from '../../src/content/books';
import { bookFraction, dafYomiFor } from '../../src/lib/reading';
import { findTanakhBook, numberLabel } from '../../src/lib/tanakh';
import { civilDay } from '../../src/lib/time';
import { useHighlights } from '../../src/state/highlights';
import { START, useReading } from '../../src/state/reading';
import { useSettings } from '../../src/state/settings';
import { useTanakh } from '../../src/state/tanakh';
import { useTheme } from '../../src/theme/ThemeProvider';

const open = (id: string) => router.push({ pathname: '/learn/[bookId]', params: { bookId: id } });

export default function LearnScreen() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const tradition = useSettings((s) => s.tradition);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const positions = useReading((s) => s.positions);
  const chunkCounts = useReading((s) => s.chunkCounts);
  const dafYomi = useReading((s) => s.dafYomi);
  const setDafYomi = useReading((s) => s.setDafYomi);
  const lastBookId = useReading((s) => s.lastBookId);
  const lastChapter = useTanakh((s) => s.last);
  const highlightCount = useHighlights((s) => s.highlights.length);
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  const books = booksFor(tradition);
  const daf = dafYomiFor(civilDay(new Date(), timeZone));
  const dafLabel = (() => {
    const talmud = findBook('talmud');
    const unit = talmud && daf.unitIndex >= 0 ? bookUnits(talmud)[daf.unitIndex] : undefined;
    if (unit) return he ? unit.labelHe : unit.labelEn;
    return `${daf.tractate} ${daf.daf}`;
  })();

  /** What the reader will open next for a book (label), or null when it is finished. */
  const currentLabel = (book: Book): string | null => {
    if (book.dafYomi && dafYomi) return dafLabel;
    const unit = bookUnits(book)[(positions[book.id] ?? START).unitIndex];
    return unit ? (he ? unit.labelHe : unit.labelEn) : null;
  };

  const todayBook = books.find((b) => b.id === lastBookId);
  const title = (b: Book) => (he ? b.titleHe : b.titleEn);
  const lastTanakhBook = lastChapter ? findTanakhBook(lastChapter.book) : undefined;
  const pillStyle = {
    alignSelf: 'flex-start',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.pill,
  } as const;

  return (
    <ScrollView
      testID="learn-screen"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingVertical: theme.spacing.md }}
    >
      <Card title={t('learn.today')} testID="learn-today">
        {todayBook ? (
          <>
            <CardText>{title(todayBook)}</CardText>
            <CardText muted>{currentLabel(todayBook) ?? t('learn.finished')}</CardText>
            <Pressable
              testID="learn-continue"
              accessibilityRole="button"
              onPress={() => open(todayBook.id)}
              style={{
                alignSelf: 'flex-start',
                paddingVertical: theme.spacing.sm,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.pill,
                backgroundColor: colors.primary,
              }}
            >
              <Text style={{ color: colors.primaryText, fontWeight: '700', fontSize: theme.font.md }}>
                {t('learn.continue')}
              </Text>
            </Pressable>
          </>
        ) : (
          <CardText muted>{t('learn.pickBook')}</CardText>
        )}
      </Card>

      <Card title={t('learn.dafYomi')} testID="learn-daf-yomi">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
          <Text style={[{ flex: 1, color: colors.text, fontSize: theme.font.md }, dir]}>{t('learn.dafYomiHint')}</Text>
          <Switch
            testID="learn-daf-yomi-toggle"
            accessibilityLabel={t('learn.dafYomi')}
            value={dafYomi}
            onValueChange={setDafYomi}
          />
        </View>
        {dafYomi ? <CardText muted>{t('learn.dafYomiToday', { label: dafLabel })}</CardText> : null}
      </Card>

      <Card title={t('mitzvot.title')} testID="learn-mitzvot">
        <CardText muted>{t('mitzvot.card')}</CardText>
        <Pressable
          testID="learn-mitzvot-open"
          accessibilityRole="button"
          onPress={() => router.push('/mitzvot')}
          style={[pillStyle, { borderWidth: 1, borderColor: colors.primary }]}
        >
          <Text style={{ color: colors.primary, fontWeight: '700', fontSize: theme.font.md }}>{t('mitzvot.browse')}</Text>
        </Pressable>
      </Card>

      <Card title={t('torah.title')} testID="learn-torah">
        <CardText muted>{t('torah.card')}</CardText>
        <Pressable
          testID="learn-torah-open"
          accessibilityRole="button"
          onPress={() => router.push('/torah')}
          style={[pillStyle, { backgroundColor: colors.primary }]}
        >
          <Text style={{ color: colors.primaryText, fontWeight: '700', fontSize: theme.font.md }}>{t('torah.open')}</Text>
        </Pressable>
      </Card>

      <Card title={t('tanakh.title')} testID="learn-tanakh">
        <CardText muted>{t('tanakh.card')}</CardText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          {lastChapter && lastTanakhBook ? (
            <Pressable
              testID="learn-tanakh-continue"
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: '/tanakh/[book]/[chapter]',
                  params: { book: lastChapter.book, chapter: String(lastChapter.chapter) },
                })
              }
              style={[pillStyle, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: colors.primaryText, fontWeight: '700', fontSize: theme.font.md }}>
                {t('tanakh.continue', {
                  label: t('tanakh.chapterLabel', {
                    book: he ? lastTanakhBook.he : lastTanakhBook.title,
                    n: numberLabel(lastChapter.chapter, he),
                  }),
                })}
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            testID="learn-tanakh-browse"
            accessibilityRole="button"
            onPress={() => router.push('/tanakh')}
            style={[pillStyle, { borderWidth: 1, borderColor: colors.primary }]}
          >
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: theme.font.md }}>{t('tanakh.browse')}</Text>
          </Pressable>
        </View>
      </Card>

      <Card title={t('notes.title')} testID="learn-notes">
        <CardText muted>{highlightCount ? t('notes.count', { count: highlightCount }) : t('notes.card')}</CardText>
        <Pressable
          testID="learn-notes-open"
          accessibilityRole="button"
          onPress={() => router.push('/notes')}
          style={[pillStyle, { borderWidth: 1, borderColor: colors.primary }]}
        >
          <Text style={{ color: colors.primary, fontWeight: '700', fontSize: theme.font.md }}>{t('notes.openList')}</Text>
        </Pressable>
      </Card>

      <Card title={t('learn.books')} testID="learn-books">
        {books.map((book) => {
          const units = bookUnits(book);
          const daily = book.dafYomi && dafYomi;
          const fraction = daily
            ? 0
            : bookFraction(positions[book.id] ?? START, units.length, chunkCounts[book.id]);
          const label = currentLabel(book);
          return (
            <Pressable
              key={book.id}
              testID={`learn-book-${book.id}`}
              accessibilityRole="button"
              onPress={() => open(book.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xs }}
            >
              <ProgressRing fraction={fraction} size={48} stroke={5} testID={`learn-ring-${book.id}`}>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>{Math.floor(fraction * 100)}%</Text>
              </ProgressRing>
              <View style={{ flex: 1 }}>
                <Text style={[{ color: colors.text, fontSize: theme.font.md, fontWeight: '600' }, dir]}>
                  {title(book)}
                </Text>
                <Text style={[{ color: colors.textMuted, fontSize: theme.font.sm }, dir]}>
                  {label ?? t('learn.finished')}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </Card>
    </ScrollView>
  );
}
