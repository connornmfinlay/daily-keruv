import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ReaderHeaderRight } from '../../../src/components/ReaderHeaderRight';
import { ReadingText } from '../../../src/components/learn/ReadingText';
import { useFocusScroll } from '../../../src/components/learn/useFocusScroll';
import { TANAKH_VERSIONS } from '../../../src/content/tanakh';
import { tanakhHighlightBookId } from '../../../src/lib/highlights';
import {
  chapterRef,
  findTanakhBook,
  isValidChapter,
  nextChapter,
  numberLabel,
  prevChapter,
  type ChapterPos,
} from '../../../src/lib/tanakh';
import { civilDay } from '../../../src/lib/time';
import { useSettings } from '../../../src/state/settings';
import { useTanakh, type ChapterCompletion } from '../../../src/state/tanakh';
import { getTextStore } from '../../../src/state/textStore';
import { useTheme } from '../../../src/theme/ThemeProvider';

type Loaded = { ref: string; he: string[]; en: string[] };

const versions = { ...TANAKH_VERSIONS };

/**
 * `/tanakh/<title>/<n>`: one chapter with verse numbers, "Mark as read" and prev/next.
 * `seg=<verse index>&hl=<highlight id>` (from a note) scrolls to that verse and pulses the highlight.
 */
export default function TanakhChapterScreen() {
  const params = useLocalSearchParams<{ book: string; chapter: string; seg?: string; hl?: string }>();
  const { theme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const tradition = useSettings((s) => s.tradition);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const openChapter = useTanakh((s) => s.openChapter);
  const markRead = useTanakh((s) => s.markRead);
  const readList = useTanakh((s) => s.read[String(params.book ?? '')]);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<(ChapterCompletion & { ref: string }) | null>(null);
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  const pos = useMemo<ChapterPos | null>(() => {
    const p = { book: String(params.book ?? ''), chapter: Number(params.chapter) };
    return isValidChapter(p) ? p : null;
  }, [params.book, params.chapter]);
  const ref = pos ? chapterRef(pos) : null;
  const book = pos ? findTanakhBook(pos.book) : undefined;
  const focusSegment = params.seg !== undefined && Number(params.seg) >= 0 ? Math.floor(Number(params.seg)) : null;
  const focus = useMemo(
    () => (focusSegment === null ? undefined : { segment: focusSegment, highlightId: params.hl ? String(params.hl) : undefined }),
    [focusSegment, params.hl],
  );
  const { scrollRef, onBodyLayout, onFocusLayout, onScrollBeginDrag } = useFocusScroll(focus !== undefined);

  useEffect(() => {
    if (pos) openChapter(pos);
  }, [pos, openChapter]);

  useEffect(() => {
    if (!pos || !ref) return;
    let active = true;
    const store = getTextStore();
    store.get(ref, versions).then(
      (text) => {
        if (!active) return;
        setLoaded({ ref, he: text.he, en: text.en });
        const next = nextChapter(pos);
        if (next) void store.prefetch([{ ref: chapterRef(next), versions }]);
      },
      () => active && setFailed(`${ref}#${attempt}`),
    );
    return () => {
      active = false;
    };
  }, [pos, ref, attempt]);

  if (!pos || !book || !ref) {
    return (
      <View style={{ flex: 1, padding: spacing.md, backgroundColor: colors.background }}>
        <Text style={{ color: colors.text, fontSize: font.md }}>{t('learn.notFound')}</Text>
      </View>
    );
  }

  const label = (p: ChapterPos) => {
    const b = findTanakhBook(p.book)!;
    return t('tanakh.chapterLabel', { book: he ? b.he : b.title, n: numberLabel(p.chapter, he) });
  };
  const go = (p: ChapterPos | null) =>
    p && router.replace({ pathname: '/tanakh/[book]/[chapter]', params: { book: p.book, chapter: String(p.chapter) } });
  const prev = prevChapter(pos);
  const next = nextChapter(pos);
  const isRead = !!readList?.includes(pos.chapter);
  const text = loaded?.ref === ref ? loaded : null;
  const error = !text && failed === `${ref}#${attempt}`;
  const shownResult = result?.ref === ref ? result : null;

  const message = (s: string, testID?: string) => (
    <Text testID={testID} style={[{ color: colors.textMuted, fontSize: font.md }, dir]}>
      {s}
    </Text>
  );

  const done = () => {
    const r = markRead(pos, civilDay(new Date(), timeZone));
    setResult({ ...r, ref });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const navButton = (target: ChapterPos | null, text: string, testID: string, end = false) => (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      disabled={!target}
      onPress={() => go(target)}
      style={{ flex: 1, opacity: target ? 1 : 0.4, padding: spacing.sm, alignItems: end ? 'flex-end' : 'flex-start' }}
    >
      <Text style={{ color: colors.primary, fontSize: font.sm, fontWeight: '600' }}>{text}</Text>
      {target ? <Text style={{ color: colors.textMuted, fontSize: font.sm }}>{label(target)}</Text> : null}
    </Pressable>
  );

  let body;
  if (error) {
    body = (
      <View style={{ gap: spacing.sm }}>
        {message(t('learn.offline'), 'tanakh-error')}
        <Pressable testID="tanakh-retry" accessibilityRole="button" onPress={() => setAttempt(attempt + 1)}>
          <Text style={{ color: colors.primary, fontSize: font.md, fontWeight: '600' }}>{t('learn.retry')}</Text>
        </Pressable>
      </View>
    );
  } else if (!text) {
    body = message(t('learn.loading'), 'tanakh-loading');
  } else {
    const count = Math.max(text.he.length, text.en.length);
    body = (
      <View testID="tanakh-body" onLayout={onBodyLayout} style={{ gap: spacing.md }}>
        {!text.en.some((s) => s.trim()) ? message(t('learn.hebrewOnly')) : null}
        <ReadingText
          he={text.he}
          en={text.en}
          tradition={tradition}
          context="tanakh"
          labels={Array.from({ length: count }, (_, i) => numberLabel(i + 1, he))}
          anchorBase={{ ref, segmentOffset: 0, bookId: tanakhHighlightBookId(pos.book) }}
          focus={focus}
          onFocusLayout={focus ? onFocusLayout : undefined}
        />
        <Pressable
          testID="tanakh-mark-read"
          accessibilityRole="button"
          onPress={done}
          style={{
            alignItems: 'center',
            paddingVertical: spacing.sm,
            borderRadius: radius.pill,
            backgroundColor: colors.primary,
          }}
        >
          <Text style={{ color: colors.primaryText, fontSize: font.md, fontWeight: '700' }}>
            {isRead ? t('tanakh.read') : t('tanakh.markRead')}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      testID="tanakh-chapter-screen"
      ref={scrollRef}
      onScrollBeginDrag={onScrollBeginDrag}
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
    >
      <Stack.Screen
        options={{ title: he ? book.he : book.title, headerRight: () => <ReaderHeaderRight context="tanakh" /> }}
      />
      <Text accessibilityRole="header" style={[{ color: colors.text, fontSize: font.xl, fontWeight: '700' }, dir]}>
        {label(pos)}
      </Text>
      {shownResult ? (
        <Text testID="tanakh-result" style={[{ color: colors.success, fontSize: font.md, fontWeight: '600' }, dir]}>
          {shownResult.alreadyRead ? t('learn.again') : t('learn.gained', { xp: shownResult.gained })}
        </Text>
      ) : null}
      {body}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {navButton(prev, t('tanakh.prev'), 'tanakh-prev')}
        {navButton(next, t('tanakh.next'), 'tanakh-next', true)}
      </View>
    </ScrollView>
  );
}
