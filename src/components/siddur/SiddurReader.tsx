import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { dayIn, type Loc } from '../../lib/calendar';
import { TEMPLE_MOUNT } from '../../lib/jerusalem';
import type { Service } from '../../lib/progress';
import { resolveService, type ResolvedSection, type ServiceId } from '../../lib/siddur';
import { getSiddurFlags, tachanunDay, tachanunReason } from '../../lib/siddurFlags';
import { tachanunNote, withTachanunNote } from '../../lib/tachanun';
import { withActionMarks } from '../../lib/siddurActions';
import { formatRefuahNames } from '../../lib/refuah';
import { basicInstructions } from '../../lib/textStyle';
import {
  basicRow,
  buildRows,
  flagsService,
  specialToday,
  withAmidahNotes,
  withRefuahNames,
  withRepetition,
  withVariants,
  type SiddurRow,
} from '../../lib/siddurReader';
import { useRefuahNames } from '../../state/refuahNames';
import { useSettings } from '../../state/settings';
import { nusachFor, useSiddurDownload } from '../../state/siddur';
import { useTheme } from '../../theme/ThemeProvider';
import { useReadingStyle } from '../useReadingStyle';
import { DownloadBanner } from './DownloadBanner';
import { PrayedButton } from './PrayedButton';
import { ReaderSectionView, SectionHeader, type Item, type ReaderSection } from './ReaderSectionView';
import { hasSectionKavanah } from './SectionKavanah';
import { nearEnd, NEAR_END_SCREENS, pinnedSection, useProgressiveSections } from './useProgressiveSections';
import { useSectionTexts } from './useSectionTexts';

/** Until a location is chosen, work out today's inserts for Jerusalem. */
const FALLBACK_LOC: Loc = { ...TEMPLE_MOUNT, timeZone: 'Asia/Jerusalem', israel: true };

/** How long the download must stay unfinished before its banner shows. */
export const BANNER_DELAY_MS = 300;

/** Section chips: a comfortable touch target. */
const CHIP_MIN_HEIGHT = 40;
const CHIP_HIT_SLOP = 6;

/** Wide enough for Hebrew and English side by side. */
const WIDE_DP = 600;

/** Services that can be marked as davened (XP and the joint streak). */
const PRAYER_SERVICES: readonly Service[] = ['shacharit', 'mincha', 'maariv'];

type Props = {
  service: ServiceId;
  now: Date;
  /** Sections mounted before scrolling (tests mount everything). */
  initialSections?: number;
};

/** A weekday service with today's inserts, in the user's text style and layout. */
export function SiddurReader({ service, now, initialSections }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, font, radius } = theme;
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const location = useSettings((s) => s.location);
  const loc = location ?? FALLBACK_LOC;
  const nusach = nusachFor(tradition);
  const download = useSiddurDownload();
  const { prefs, layout, styles } = useReadingStyle('siddur');
  const wide = useWindowDimensions().width >= WIDE_DP;
  const listRef = useRef<ScrollViewInstance>(null);

  const weekday = dayIn(now, loc.timeZone).getDay();
  const flags = useMemo(
    () => getSiddurFlags(now, loc, tradition, flagsService(service)),
    [now, loc, tradition, service],
  );
  const isTachanunDay = useMemo(
    () => tachanunDay(now, loc, tradition, flagsService(service)),
    [now, loc, tradition, service],
  );
  // Why there is no Tachanun today, or when else it is skipped: both languages, for the layouts.
  const tachanunText = useMemo(() => {
    const note = tachanunNote(tachanunReason(now, loc, tradition, flagsService(service)));
    const line = (lng: 'en' | 'he') =>
      t(note.key, { lng, reason: note.reasonKey ? t(note.reasonKey, { lng }) : '' });
    return { en: line('en'), he: line('he'), source: note.source };
  }, [now, loc, tradition, service, t]);
  const resolved = useMemo(
    () => resolveService(nusach, service, flags, weekday).filter((r) => r.include),
    [nusach, service, flags, weekday],
  );
  const texts = useSectionTexts(
    nusach,
    useMemo(() => resolved.map((r) => r.section), [resolved]),
    `${download.status}:${download.progress.done}`,
  );

  const { nikud, kabbalisticName, kavanahNotes, actionMarkers } = prefs;
  // Basic instructions apply only when Hebrew leads; the English only layout is always full.
  const basic = basicInstructions(prefs.instructions, layout);
  const refuahEntries = useRefuahNames((s) => s.entries);
  const refuahNames = useMemo(() => formatRefuahNames(refuahEntries), [refuahEntries]);
  const sections: ReaderSection[] = useMemo(() => {
    // Rows per section (without the source's commentary in basic mode, Ya'aleh V'Yavo's occasion
    // lines split out), with the bundled bowing
    // and stepping notes placed across the service, and the user's names in the Healing blessing.
    const noted = withAmidahNotes(
      resolved.map((r) => {
        const text = texts[r.section.ref];
        const all = text ? buildRows(text, r, { nikud, kabbalisticName }) : [];
        const kept = basic ? all.map(basicRow).filter((x): x is SiddurRow => x !== null) : all;
        // Modim DeRabbanan and Birkat Kohanim, set apart as the chazan's repetition only.
        const shown = withRepetition(kept, r.section.id);
        // Ya'aleh V'Yavo's occasion lines, today's highlighted.
        const rows = withVariants(shown, r.section.id, flags.yaalehOccasion);
        return { id: r.section.id, rows };
      }),
      nusach,
      service,
      { basic },
    );
    // One line where Tachanun is, or would be.
    const withNote = withTachanunNote(
      resolved.map((r, i) => ({ id: r.section.id, rows: noted[i] })),
      nusach,
      service,
      tachanunText,
    );
    const named = withRefuahNames(
      resolved.map((r, i) => ({ id: r.section.id, rows: withNote[i] })),
      nusach,
      service,
      refuahNames,
      nikud,
    );
    // Triangles at the words where you bow, stand straight or rise.
    const rows = actionMarkers
      ? withActionMarks(resolved.map((r, i) => ({ id: r.section.id, rows: named[i] })), nusach, service, undefined, { sukkot: flags.sukkot, tachanunDay: isTachanunDay })
      : named;
    return resolved.map((r, i) => {
      const intro: Item[] = hasSectionKavanah(r.section.id, kavanahNotes)
        ? [{ key: `${r.section.id}-kavanah`, intro: r.section.id }]
        : [];
      return {
        key: r.section.id,
        resolved: r,
        special: specialToday(r.section.when, flags, weekday),
        data: [
          ...intro,
          ...(texts[r.section.ref]
            ? rows[i]
            : [{ key: `${r.section.id}-pending`, pending: true as const }]),
        ],
      };
    });
  }, [resolved, texts, flags, weekday, nikud, kabbalisticName, basic, kavanahNotes, nusach, service, refuahNames, actionMarkers, isTachanunDay, tachanunText]);

  // A plain ScrollView, not a virtualised list: RN's list sizes the spacers above the viewport
  // from an average row height, so with rows from one line to a long blessing the content under the
  // reader moved and the render window flipped back and forth by itself (task 101). Sections are
  // mounted progressively and never unmounted.
  const { mounted, done, more, ensure } = useProgressiveSections(sections.length, initialSections);
  const shown = useMemo(() => sections.slice(0, mounted), [sections, mounted]);
  // Each section's top in the scroll content, from its own layout.
  const offsets = useRef(new Map<string, number>());
  const viewport = useRef(0);
  const pendingJump = useRef<string | null>(null);
  // The section whose title is pinned above the text once its own heading has scrolled away.
  const [current, setCurrent] = useState<string | null>(null);
  // The bar's own height, so it gets out of the way of the next heading.
  const barHeight = useRef(0);
  const onSectionLayout = useCallback((key: string, y: number) => {
    offsets.current.set(key, y);
    if (pendingJump.current === key) {
      pendingJump.current = null;
      listRef.current?.scrollTo({ y, animated: false });
    }
  }, []);
  const jumpTo = (sectionIndex: number) => {
    const key = sections[sectionIndex].key;
    const y = offsets.current.get(key);
    if (sectionIndex < mounted && y !== undefined) {
      pendingJump.current = null;
      listRef.current?.scrollTo({ y, animated: false });
    } else {
      // Mount the sections up to it first; it scrolls there once laid out.
      pendingJump.current = key;
    }
    ensure(sectionIndex);
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    const y = contentOffset.y;
    if (nearEnd({ offset: y, viewport: layoutMeasurement.height, content: contentSize.height })) more();
    const pinned = pinnedSection(
      shown.map((s) => offsets.current.get(s.key)),
      y,
      barHeight.current,
    );
    setCurrent(pinned === null ? null : shown[pinned].key);
  };
  // Fill the first screens even before the reader scrolls. Checked on both events, since either the
  // content size or the scroll view's own layout can arrive first.
  const contentHeight = useRef(0);
  const fillScreens = () => {
    if (viewport.current > 0 && contentHeight.current < viewport.current * (1 + NEAR_END_SCREENS)) more();
  };
  const onContentSizeChange = (_w: number, h: number) => {
    contentHeight.current = h;
    fillScreens();
  };
  const onListLayout = (e: LayoutChangeEvent) => {
    viewport.current = e.nativeEvent.layout.height;
    fillScreens();
  };
  const currentSection = current ? shown.find((s) => s.key === current) : undefined;
  const amidahIndex = sections.findIndex((s) => s.key === 'amidah');
  const prayer = PRAYER_SERVICES.find((s) => s === service);
  // Opening the siddur re-checks the download (downloading, then complete at once): show the
  // banner only once it has been needed for a moment, so it does not flash and move the list.
  const needsBanner = download.status !== 'complete' || !!download.lastError;
  const [bannerDue, setBannerDue] = useState(false);
  if (!needsBanner && bannerDue) setBannerDue(false);
  useEffect(() => {
    if (!needsBanner) return;
    const id = setTimeout(() => setBannerDue(true), BANNER_DELAY_MS);
    return () => clearTimeout(id);
  }, [needsBanner]);
  const banner = needsBanner && bannerDue;
  const title = (r: ResolvedSection) => (lang === 'he' ? r.section.titleHe : r.section.titleEn);

  // A little taller than the text, with a margin of touch around it, so it is easy to press.
  const chip = {
    minHeight: CHIP_MIN_HEIGHT,
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  } as const;

  return (
    <View testID="siddur-reader" style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        horizontal
        accessibilityLabel={t('siddur.sections')}
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, borderBottomWidth: 1, borderColor: colors.border }}
        contentContainerStyle={{ padding: spacing.sm, gap: spacing.sm }}
      >
        {amidahIndex >= 0 ? (
          <Pressable
            testID="jump-to-amidah"
            hitSlop={CHIP_HIT_SLOP}
            accessibilityRole="button"
            onPress={() => jumpTo(amidahIndex)}
            style={[chip, { borderColor: colors.accent, backgroundColor: colors.surfaceAlt }]}
          >
            <Text style={{ color: colors.primary, fontSize: font.sm, fontWeight: '600' }}>
              {t('siddur.jumpToAmidah')}
            </Text>
          </Pressable>
        ) : null}
        {sections.map((s, i) => (
          <Pressable
            key={s.key}
            testID={`jump-${s.key}`}
            hitSlop={CHIP_HIT_SLOP}
            accessibilityRole="button"
            onPress={() => jumpTo(i)}
            style={chip}
          >
            <Text style={{ color: colors.text, fontSize: font.sm }}>{title(s.resolved)}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {/* Outside the list, so its header keeps one height while the download progresses. */}
      {banner ? (
        <View testID="siddur-status" style={{ padding: spacing.md }}>
          <DownloadBanner {...download} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <ScrollView
          testID="siddur-list"
          ref={listRef}
          onScroll={onScroll}
          scrollEventThrottle={32}
          onLayout={onListLayout}
          onContentSizeChange={onContentSizeChange}
        >
          <View style={{ padding: spacing.md, gap: spacing.sm }}>
            {location ? null : (
              <Text testID="siddur-no-location" style={{ color: colors.textMuted, fontSize: font.sm }}>
                {t('siddur.noLocation')}
              </Text>
            )}
          </View>
          {shown.map((s) => (
            <ReaderSectionView
              key={s.key}
              section={s}
              layout={layout}
              styles={styles}
              lang={lang}
              wide={wide}
              kavanahNotes={kavanahNotes}
              onLayout={onSectionLayout}
            />
          ))}
          {done && prayer ? <PrayedButton service={prayer} /> : null}
        </ScrollView>
        {/* Over the text, not in it: the pinned title never changes the content's height. */}
        {currentSection ? (
          <View
            testID="siddur-current-section"
            pointerEvents="none"
            onLayout={(e) => {
              barHeight.current = e.nativeEvent.layout.height;
            }}
            style={{ position: 'absolute', top: 0, start: 0, end: 0 }}
          >
            <SectionHeader section={currentSection} layout={layout} styles={styles} lang={lang} idPrefix="current-section" />
          </View>
        ) : null}
      </View>
    </View>
  );
}
