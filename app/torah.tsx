import * as Haptics from 'expo-haptics';
import { Stack } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Modal, Pressable, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';

import { useReadingStyle } from '../src/components/useReadingStyle';
import { TANAKH_VERSIONS } from '../src/content/tanakh';
import { getParshaWeek, loadParsha } from '../src/lib/parsha';
import { stripNikud } from '../src/lib/siddurText';
import { findTanakhBook, numberLabel } from '../src/lib/tanakh';
import { chapterInsight } from '../src/lib/torahInsights';
import { civilDay } from '../src/lib/time';
import {
  FEED_START,
  inRange,
  isValidVerse,
  nextTorahChapter,
  parshaRange,
  prevTorahChapter,
  verseKey,
  versesInChapter,
  type FeedMode,
  type VersePos,
  type VerseRange,
} from '../src/lib/torahFeed';
import { useSettings } from '../src/state/settings';
import { useTanakh } from '../src/state/tanakh';
import { getTextStore } from '../src/state/textStore';
import { useTorahFeed } from '../src/state/torahFeed';
import { useTheme } from '../src/theme/ThemeProvider';

const versions = { ...TANAKH_VERSIONS };

type Chapter = { book: string; chapter: number; he: string[]; en: string[] };

type Item =
  | { kind: 'verse'; key: string; pos: VersePos; he: string; en: string; firstOfChapter: boolean; lastOfChapter: boolean }
  | { kind: 'back'; key: string; to: { book: string; chapter: number } }
  | { kind: 'end'; key: string };

const chapterKey = (book: string, chapter: number) => `${book}.${chapter}`;

/** Hebrew and English font sizes that keep a long verse on one screen. */
function sizesFor(he: string): { he: number; en: number } {
  const n = he.length;
  if (n < 90) return { he: 32, en: 19 };
  if (n < 170) return { he: 27, en: 17 };
  if (n < 270) return { he: 23, en: 16 };
  return { he: 20, en: 15 };
}

/**
 * `/torah`: the Five Books of Moses as a vertical feed, one verse per full-screen card. Either
 * continues from the last verse seen (Genesis 1:1 → Deuteronomy) or shows this week's parsha.
 */
export default function TorahFeedScreen() {
  const { theme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const israel = useSettings((s) => s.location?.israel ?? false);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const mode = useTorahFeed((s) => s.mode);
  const setMode = useTorahFeed((s) => s.setMode);
  const see = useTorahFeed((s) => s.see);
  const markRead = useTanakh((s) => s.markRead);
  const { styles: textStyles, prefs, layout } = useReadingStyle('tanakh');
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  // This week's parsha and its verses (none in a week when a holiday reading replaces it).
  const week = useMemo(() => getParshaWeek(new Date(), israel), [israel]);
  const weekKey = civilDay(week.end, timeZone);
  const range = useMemo<VerseRange | null>(() => parshaRange(week.ids), [week]);
  const parshaTitle = week.ids
    .map((id) => loadParsha(id))
    .map((p, i) => (p ? (he ? p.titleHe : p.titleEn) : week.ids[i]))
    .join(he ? '־' : '–');

  // Where the feed starts: the saved verse for this mode, else the start of the Torah or the parsha.
  const startFor = useCallback(
    (m: FeedMode): VersePos | null => {
      const state = useTorahFeed.getState();
      if (m === 'continue') return isValidVerse(state.position) ? state.position : FEED_START;
      if (!range) return null;
      const saved = state.parsha?.week === weekKey ? state.parsha.position : null;
      return saved && inRange(range, saved) ? saved : { book: range.book, ...range.start };
    },
    [range, weekKey],
  );

  const [start, setStart] = useState<VersePos | null>(() => startFor(mode));
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [height, setHeight] = useState(0);
  /** The chapter whose AI insight sheet is open. */
  const [insightFor, setInsightFor] = useState<{ book: string; chapter: number } | null>(null);
  const loading = useRef(new Set<string>());
  const markedRead = useRef(new Set<string>());

  /** Starts the feed again from a verse (another mode, or an earlier chapter). */
  const restart = (pos: VersePos | null) => {
    loading.current.clear();
    setChapters([]);
    setFailed(false);
    setStart(pos);
  };

  const chapterRange = mode === 'parsha' ? range : null;
  const lastChapter = chapters[chapters.length - 1];
  const nextToLoad = useMemo(() => {
    if (!start) return null;
    if (!lastChapter) return { book: start.book, chapter: start.chapter };
    const next = nextTorahChapter(lastChapter.book, lastChapter.chapter);
    if (!next) return null;
    if (chapterRange && (next.book !== chapterRange.book || next.chapter > chapterRange.end.chapter)) return null;
    return next;
  }, [start, lastChapter, chapterRange]);

  const load = useCallback(
    (target: { book: string; chapter: number } | null) => {
      if (!target) return;
      const key = chapterKey(target.book, target.chapter);
      if (loading.current.has(key)) return;
      loading.current.add(key);
      const store = getTextStore();
      const ref = `${target.book} ${target.chapter}`;
      store.get(ref, versions).then(
        (text) => {
          setChapters((list) =>
            list.some((c) => c.book === target.book && c.chapter === target.chapter)
              ? list
              : [...list, { ...target, he: text.he, en: text.en }],
          );
          // Keep the chapter after next ready for offline swiping.
          const after = nextTorahChapter(target.book, target.chapter);
          if (after) void store.prefetch([{ ref: `${after.book} ${after.chapter}`, versions }]);
        },
        () => {
          loading.current.delete(key);
          setFailed(true);
        },
      );
    },
    [],
  );

  // The first chapter, and again after "Try again".
  useEffect(() => {
    if (start && chapters.length === 0) load({ book: start.book, chapter: start.chapter });
  }, [start, chapters.length, load, attempt]);

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    if (!start) return out;
    const first = chapters[0];
    // Resuming mid-Torah: offer the chapter before as the first card.
    const before = first && first.chapter === start.chapter ? prevTorahChapter(first.book, first.chapter) : null;
    const canGoBack = before && (!chapterRange || (before.book === chapterRange.book && before.chapter >= chapterRange.start.chapter));
    if (canGoBack && before) out.push({ kind: 'back', key: `back.${verseKey(start)}`, to: before });
    chapters.forEach((c) => {
      const verses = versesInChapter(c.book, c.chapter, c.he.length, chapterRange);
      verses.forEach((v, vi) => {
        out.push({
          kind: 'verse',
          key: verseKey({ book: c.book, chapter: c.chapter, verse: v }),
          pos: { book: c.book, chapter: c.chapter, verse: v },
          he: c.he[v - 1] ?? '',
          en: c.en[v - 1] ?? '',
          firstOfChapter: vi === 0 && v === 1,
          lastOfChapter: v === c.he.length,
        });
      });
    });
    if (chapters.length && !nextToLoad) out.push({ kind: 'end', key: 'end' });
    return out;
  }, [chapters, start, chapterRange, nextToLoad]);

  // Index of the saved verse once its chapter is there; the list mounts only then.
  const initialIndex = useMemo(() => {
    if (!start) return 0;
    const i = items.findIndex((it) => it.kind === 'verse' && verseKey(it.pos) === verseKey(start));
    return Math.max(0, i);
  }, [items, start]);
  const ready = height > 0 && items.some((it) => it.kind === 'verse');

  // FlatList needs one stable callback; it calls the latest handler through a ref.
  const handleSeen = useRef<(item: Extract<Item, { kind: 'verse' }>) => void>(() => {});
  const [onViewable] = useState(
    () =>
      ({ viewableItems }: { viewableItems: { item: Item; isViewable: boolean }[] }) => {
        const item = viewableItems.find((v) => v.isViewable)?.item;
        if (item?.kind === 'verse') handleSeen.current(item);
      },
  );
  const onSeen = (item: Extract<Item, { kind: 'verse' }>) => {
    see(mode, item.pos, mode === 'parsha' ? weekKey : undefined);
    if (item.lastOfChapter) {
      const key = chapterKey(item.pos.book, item.pos.chapter);
      // Only a chapter shown from its first verse counts as read.
      const chapterItems = items.filter((it) => it.kind === 'verse' && chapterKey(it.pos.book, it.pos.chapter) === key);
      const whole = chapterItems[0]?.kind === 'verse' && chapterItems[0].firstOfChapter;
      if (whole && !markedRead.current.has(key)) {
        markedRead.current.add(key);
        const r = markRead({ book: item.pos.book, chapter: item.pos.chapter }, civilDay(new Date(), timeZone));
        if (!r.alreadyRead) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    }
  };
  useEffect(() => {
    handleSeen.current = onSeen;
  });

  const switchMode = (m: FeedMode) => {
    if (m === mode) return;
    setMode(m);
    restart(startFor(m));
  };

  const label = (pos: VersePos) => {
    const b = findTanakhBook(pos.book);
    const name = he ? (b?.he ?? pos.book) : pos.book;
    return `${name} ${numberLabel(pos.chapter, he)}:${numberLabel(pos.verse, he)}`;
  };

  const renderItem = ({ item, index }: { item: Item; index: number }) => {
    const box = { height, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, justifyContent: 'center' } as const;
    if (item.kind === 'back') {
      const b = findTanakhBook(item.to.book);
      return (
        <View style={[box, { alignItems: 'center', gap: spacing.md }]}>
          <Pressable
            testID="torah-back"
            accessibilityRole="button"
            onPress={() => restart({ book: item.to.book, chapter: item.to.chapter, verse: 1 })}
            style={{ padding: spacing.md, borderRadius: radius.pill, backgroundColor: colors.surface }}
          >
            <Text style={{ color: colors.primary, fontSize: font.md, fontWeight: '700' }}>
              {t('torah.back', { label: `${he ? (b?.he ?? item.to.book) : item.to.book} ${numberLabel(item.to.chapter, he)}` })}
            </Text>
          </Pressable>
          <Text style={[{ color: colors.textMuted, fontSize: font.sm }, dir]}>{t('torah.swipeHint')}</Text>
        </View>
      );
    }
    if (item.kind === 'end') {
      return (
        <View testID="torah-end" style={[box, { alignItems: 'center', gap: spacing.md }]}>
          <Text style={[{ color: colors.text, fontSize: font.lg, fontWeight: '700', textAlign: 'center' }]}>
            {mode === 'parsha' ? t('torah.endParsha', { name: parshaTitle }) : t('torah.endTorah')}
          </Text>
          {mode === 'parsha' ? (
            <Pressable testID="torah-end-continue" accessibilityRole="button" onPress={() => switchMode('continue')}>
              <Text style={{ color: colors.primary, fontSize: font.md, fontWeight: '700' }}>{t('torah.toContinue')}</Text>
            </Pressable>
          ) : null}
        </View>
      );
    }
    const sizes = sizesFor(item.he);
    const heText = prefs.nikud ? item.he : stripNikud(item.he);
    const showHe = layout !== 'en';
    const showEn = layout !== 'he' && !!item.en;
    return (
      <View testID={`torah-verse-${item.key}`} style={[box, { gap: spacing.lg }]}>
        <Text style={[{ color: colors.textMuted, fontSize: font.sm, fontWeight: '700', letterSpacing: 0.5 }, dir]}>
          {label(item.pos)}
        </Text>
        {showHe ? (
          <Text
            style={[
              textStyles.he,
              { fontSize: sizes.he, lineHeight: sizes.he * 1.55, writingDirection: 'rtl', textAlign: 'right' },
            ]}
          >
            {heText}
          </Text>
        ) : null}
        {showEn ? (
          <Text style={[textStyles.en, { fontSize: sizes.en, lineHeight: sizes.en * 1.45, writingDirection: 'ltr', textAlign: 'left' }]}>
            {item.en}
          </Text>
        ) : null}
        {chapterInsight(item.pos.book, item.pos.chapter) ? (
          <Pressable
            testID={`torah-insight-${item.key}`}
            accessibilityRole="button"
            onPress={() => setInsightFor({ book: item.pos.book, chapter: item.pos.chapter })}
            style={{
              alignSelf: 'center',
              flexDirection: 'row',
              gap: spacing.xs,
              paddingVertical: spacing.sm,
              paddingHorizontal: spacing.md,
              borderRadius: radius.pill,
              borderWidth: 1,
              borderColor: colors.accent,
            }}
          >
            <Text style={{ color: colors.accent, fontSize: font.sm, fontWeight: '700' }}>✦ {t('torah.insights')}</Text>
          </Pressable>
        ) : null}
        {index === initialIndex && index < 2 ? (
          <Text style={[{ color: colors.textMuted, fontSize: font.sm, textAlign: 'center', marginTop: spacing.md }]}>
            {t('torah.swipeHint')}
          </Text>
        ) : null}
      </View>
    );
  };

  const segment = (m: FeedMode, text: string) => {
    const on = mode === m;
    return (
      <Pressable
        testID={`torah-mode-${m}`}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        onPress={() => switchMode(m)}
        style={{
          flex: 1,
          paddingVertical: spacing.sm,
          alignItems: 'center',
          borderRadius: radius.pill,
          backgroundColor: on ? colors.primary : 'transparent',
        }}
      >
        <Text style={{ color: on ? colors.primaryText : colors.text, fontSize: font.sm, fontWeight: '700' }} numberOfLines={1}>
          {text}
        </Text>
      </Pressable>
    );
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h !== height) setHeight(h);
  };

  let body;
  if (mode === 'parsha' && !range) {
    body = (
      <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg }}>
        <Text testID="torah-no-parsha" style={[{ color: colors.textMuted, fontSize: font.md }, dir]}>
          {t('torah.noParsha')}
        </Text>
      </View>
    );
  } else if (failed && !ready) {
    body = (
      <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.sm }}>
        <Text testID="torah-error" style={[{ color: colors.textMuted, fontSize: font.md }, dir]}>
          {t('learn.offline')}
        </Text>
        <Pressable
          testID="torah-retry"
          accessibilityRole="button"
          onPress={() => {
            setFailed(false);
            loading.current.clear();
            setAttempt(attempt + 1);
          }}
        >
          <Text style={{ color: colors.primary, fontSize: font.md, fontWeight: '600' }}>{t('learn.retry')}</Text>
        </Pressable>
      </View>
    );
  } else {
    body = (
      <View testID="torah-body" style={{ flex: 1 }} onLayout={onLayout}>
        {ready ? (
          <FlatList
            key={`${mode}.${start ? verseKey(start) : ''}`}
            testID="torah-feed"
            data={items}
            keyExtractor={(it) => it.key}
            renderItem={renderItem}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            decelerationRate="fast"
            getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
            initialScrollIndex={initialIndex}
            initialNumToRender={3}
            windowSize={5}
            onViewableItemsChanged={onViewable}
            viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
            onEndReachedThreshold={3}
            onEndReached={() => load(nextToLoad)}
          />
        ) : (
          <Text style={[{ color: colors.textMuted, fontSize: font.md, padding: spacing.lg }, dir]}>{t('torah.loading')}</Text>
        )}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: t('torah.title') }} />
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.xs }}>
        <View
          style={{
            flexDirection: he ? 'row-reverse' : 'row',
            backgroundColor: colors.surface,
            borderRadius: radius.pill,
            padding: 3,
          }}
        >
          {segment('continue', t('torah.modeContinue'))}
          {segment('parsha', t('torah.modeParsha'))}
        </View>
        {mode === 'parsha' && range ? (
          <Text testID="torah-parsha-name" style={[{ color: colors.textMuted, fontSize: font.sm, textAlign: 'center' }]}>
            {t('torah.parshaOf', { name: parshaTitle })}
          </Text>
        ) : null}
      </View>
      {body}
      <InsightSheet target={insightFor} onClose={() => setInsightFor(null)} he={he} />
    </View>
  );
}

/** The AI-written insight for a chapter, in a bottom sheet, clearly labelled as AI. */
function InsightSheet({
  target,
  onClose,
  he,
}: {
  target: { book: string; chapter: number } | null;
  onClose: () => void;
  he: boolean;
}) {
  const { theme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const insight = target ? chapterInsight(target.book, target.chapter) : null;
  const book = target ? findTanakhBook(target.book) : undefined;
  return (
    <Modal visible={!!insight} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={onClose} accessibilityLabel={t('torah.close')} />
      {insight && target ? (
        <View
          testID="torah-insight-sheet"
          style={{
            maxHeight: '75%',
            backgroundColor: colors.background,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            padding: spacing.lg,
            gap: spacing.md,
          }}
        >
          <Text style={{ color: colors.text, fontSize: font.lg, fontWeight: '700' }}>
            {t('torah.insightTitle', {
              label: `${he ? (book?.he ?? target.book) : target.book} ${numberLabel(target.chapter, he)}`,
            })}
          </Text>
          <Text testID="torah-insight-ai" style={{ color: colors.accent, fontSize: font.sm, fontWeight: '600' }}>
            {t('torah.aiLabel')}
          </Text>
          <ScrollView contentContainerStyle={{ gap: spacing.md }}>
            {he ? <Text style={{ color: colors.textMuted, fontSize: font.sm }}>{t('torah.englishOnly')}</Text> : null}
            <Text style={{ color: colors.textMuted, fontSize: font.sm, fontWeight: '700' }}>{t('torah.whatHappens')}</Text>
            <Text style={{ color: colors.text, fontSize: font.md, lineHeight: font.md * 1.5, writingDirection: 'ltr', textAlign: 'left' }}>
              {insight.summary}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: font.sm, fontWeight: '700' }}>{t('torah.worthNoticing')}</Text>
            <Text style={{ color: colors.text, fontSize: font.md, lineHeight: font.md * 1.5, writingDirection: 'ltr', textAlign: 'left' }}>
              {insight.insight}
            </Text>
          </ScrollView>
          <Pressable testID="torah-insight-close" accessibilityRole="button" onPress={onClose} style={{ alignSelf: 'center', padding: spacing.sm }}>
            <Text style={{ color: colors.primary, fontSize: font.md, fontWeight: '700' }}>{t('torah.close')}</Text>
          </Pressable>
        </View>
      ) : null}
    </Modal>
  );
}
