import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { PARSHA_BOOK_ID, TANAKH_BOOK_ID, type Book, type BookUnit } from '../../content/books';
import {
  chunkSegments,
  dafYomiFor,
  firstOpenChunk,
  unitsToPrefetch,
  type Position,
} from '../../lib/reading';
import { civilDay } from '../../lib/time';
import type { SefariaText } from '../../services/sefaria';
import { START, useReading, type ChunkCompletion } from '../../state/reading';
import { useSettings } from '../../state/settings';
import { syncTrackChapter } from '../../state/tanakh';
import { getTextStore } from '../../state/textStore';
import { useTheme } from '../../theme/ThemeProvider';
import { ReadingText } from './ReadingText';
import { useFocusScroll } from './useFocusScroll';

type Props = {
  book: Book;
  units: readonly BookUnit[];
  /** Key for progress and chunk ids; defaults to the book id. */
  progressId?: string;
  /**
   * Open at this place (e.g. from a note) instead of the saved position; progress is not moved.
   * The reader scrolls to the segment and pulses the highlight, if given.
   */
  focus?: { ref: string; segment: number; highlightId?: string };
};

type Loaded = { unitIndex: number; he: string[]; en: string[] };

/** Fetches a unit (retrying the fallback Hebrew version when the first has none). */
async function loadUnit(unit: BookUnit): Promise<SefariaText> {
  const store = getTextStore();
  const text = await store.get(unit.ref, unit.versions);
  if (text.he.some((s) => s.trim()) || !unit.heFallback) return text;
  return store.get(unit.ref, { he: unit.heFallback, en: unit.versions.en });
}

const request = (u: BookUnit) => ({ ref: u.ref, versions: u.versions });

/**
 * Reads a book one bite-size chunk at a time. "Done" awards XP once per chunk and counts the
 * day for the joint streak; the next few chunks are prefetched so reading works offline.
 */
export function BookReader({ book, units, progressId = book.id, focus }: Props) {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const dafYomiOn = useReading((s) => s.dafYomi);
  const stored = useReading((s) => s.positions[progressId]) ?? START;
  const completed = useReading((s) => s.completedChunks);
  const completeChunk = useReading((s) => s.completeChunk);
  const setChunkCount = useReading((s) => s.setChunkCount);
  const openBook = useReading((s) => s.openBook);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  /** Load key (ref + attempt) that failed; a retry or another unit clears it. */
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<ChunkCompletion | null>(null);
  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  const today = civilDay(new Date(), timeZone);
  const focusIndex = focus ? units.findIndex((u) => u.ref === focus.ref) : -1;
  const daf = book.dafYomi && dafYomiOn && focusIndex < 0 ? dafYomiFor(today) : null;
  const unitIndex = focusIndex >= 0 ? focusIndex : daf ? daf.unitIndex : stored.unitIndex;
  const unit = units[unitIndex] as BookUnit | undefined;
  const loadKey = unit ? `${unit.ref}#${attempt}` : null;
  const error = loadKey !== null && failedKey === loadKey;
  const { scrollRef, onBodyLayout, onFocusLayout, onScrollBeginDrag } = useFocusScroll(focusIndex >= 0);

  useEffect(() => {
    if (progressId === book.id) openBook(book.id);
  }, [book.id, progressId, openBook]);

  useEffect(() => {
    if (!unit) return;
    let active = true;
    loadUnit(unit).then(
      (text) => {
        if (!active) return;
        // Only show English we asked for by name (free licence); otherwise Hebrew only.
        setLoaded({ unitIndex, he: text.he, en: unit.versions.en ? text.en : [] });
      },
      () => active && setFailedKey(`${unit.ref}#${attempt}`),
    );
    return () => {
      active = false;
    };
  }, [unit, unitIndex, attempt]);

  const chunks = useMemo(
    () => (loaded && loaded.unitIndex === unitIndex ? chunkSegments(loaded.he, loaded.en) : null),
    [loaded, unitIndex],
  );

  let chunkIndex: number | null = null;
  if (chunks && focusIndex >= 0) {
    const at = chunks.findIndex((c) => focus!.segment >= c.start && focus!.segment < c.end);
    chunkIndex = Math.max(0, at);
  } else if (chunks) {
    chunkIndex = daf
      ? firstOpenChunk(progressId, unitIndex, chunks.length, completed)
      : Math.min(stored.chunkIndex, Math.max(0, chunks.length - 1));
  }
  const pos: Position | null = chunkIndex === null ? null : { unitIndex, chunkIndex };
  const shownChunk = chunks && chunkIndex !== null ? chunks[chunkIndex] : undefined;
  // Stable slices so highlighted segments are not re-tokenised on every render.
  const slice = useMemo(
    () => (loaded && shownChunk
      ? { he: loaded.he.slice(shownChunk.start, shownChunk.end), en: loaded.en.slice(shownChunk.start, shownChunk.end) }
      : null),
    [loaded, shownChunk],
  );

  useEffect(() => {
    if (chunks && !daf && focusIndex < 0) setChunkCount(progressId, chunks.length);
  }, [chunks, daf, focusIndex, progressId, setChunkCount]);

  useEffect(() => {
    if (!chunks || !pos) return;
    const ahead = unitsToPrefetch(pos, chunks.length, units.length).map((u) => request(units[u]));
    if (ahead.length) void getTextStore().prefetch(ahead);
    // Re-run only when the position moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chunks, pos?.unitIndex, pos?.chunkIndex, units]);

  const message = (text: string, testID?: string) => (
    <Text testID={testID} style={[{ color: colors.textMuted, fontSize: theme.font.md }, dir]}>
      {text}
    </Text>
  );

  let body;
  if (daf && daf.unitIndex < 0) {
    body = message(t('learn.dafYomiNone', { label: `${daf.tractate} ${daf.daf}` }), 'reader-daf-none');
  } else if (!unit) {
    body = message(t('learn.finished'), 'reader-finished');
  } else if (error) {
    body = (
      <View style={{ gap: theme.spacing.sm }}>
        {message(t('learn.offline'), 'reader-error')}
        <Pressable testID="reader-retry" accessibilityRole="button" onPress={() => setAttempt(attempt + 1)}>
          <Text style={{ color: colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>{t('learn.retry')}</Text>
        </Pressable>
      </View>
    );
  } else if (!chunks) {
    body = message(t('learn.loading'), 'reader-loading');
  } else if (!pos) {
    body = message(t('learn.dafDone'), 'reader-daf-done');
  } else {
    const chunk = chunks[pos.chunkIndex];
    const done = () => {
      const r = completeChunk(
        progressId,
        pos,
        { chunkCount: chunks.length, unitCount: units.length },
        today,
      );
      syncTrackChapter(progressId, pos.unitIndex, chunks.length);
      setResult(r);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    };
    body = (
      <View testID="reader-body" onLayout={onBodyLayout} style={{ gap: theme.spacing.md }}>
        <Text testID="reader-chunk" style={[{ color: colors.textMuted, fontSize: theme.font.sm }, dir]}>
          {t('learn.chunk', { n: pos.chunkIndex + 1, total: chunks.length })}
        </Text>
        {loaded && !loaded.en.some((s) => s.trim()) ? message(t('learn.hebrewOnly')) : null}
        {chunk && slice ? (
          <ReadingText
            he={slice.he}
            en={slice.en}
            remaGlosses={book.remaGlosses}
            tradition={tradition}
            context={book.id === TANAKH_BOOK_ID || book.id === PARSHA_BOOK_ID ? 'tanakh' : 'books'}
            anchorBase={{ ref: units[unitIndex].ref, segmentOffset: chunk.start, bookId: book.id }}
            focus={focusIndex >= 0 ? { segment: focus!.segment, highlightId: focus!.highlightId } : undefined}
            onFocusLayout={focusIndex >= 0 ? onFocusLayout : undefined}
          />
        ) : null}
        <Pressable
          testID="reader-done"
          accessibilityRole="button"
          onPress={done}
          style={{
            alignItems: 'center',
            paddingVertical: theme.spacing.sm,
            borderRadius: theme.radius.pill,
            backgroundColor: colors.primary,
          }}
        >
          <Text style={{ color: colors.primaryText, fontSize: theme.font.md, fontWeight: '700' }}>{t('learn.done')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      testID="book-reader"
      ref={scrollRef}
      onScrollBeginDrag={onScrollBeginDrag}
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
    >
      <Text accessibilityRole="header" style={[{ color: colors.text, fontSize: theme.font.xl, fontWeight: '700' }, dir]}>
        {unit ? (he ? unit.labelHe : unit.labelEn) : he ? book.titleHe : book.titleEn}
      </Text>
      {result ? (
        <Text testID="reader-result" style={[{ color: colors.success, fontSize: theme.font.md, fontWeight: '600' }, dir]}>
          {result.alreadyCompleted ? t('learn.again') : t('learn.gained', { xp: result.gained })}
        </Text>
      ) : null}
      {body}
    </ScrollView>
  );
}
