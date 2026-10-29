import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, ScrollView, SectionList, Text, useWindowDimensions, View } from 'react-native';

import { dayIn, type Loc } from '../../lib/calendar';
import { TEMPLE_MOUNT } from '../../lib/jerusalem';
import type { Service } from '../../lib/progress';
import { resolveService, type ResolvedSection, type ServiceId, type SiddurSectionId } from '../../lib/siddur';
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
  type ReaderRow,
  type SiddurRow,
} from '../../lib/siddurReader';
import { useRefuahNames } from '../../state/refuahNames';
import { useSettings } from '../../state/settings';
import { nusachFor, useSiddurDownload } from '../../state/siddur';
import { useTheme } from '../../theme/ThemeProvider';
import { useReadingStyle } from '../useReadingStyle';
import { DownloadBanner } from './DownloadBanner';
import { PrayedButton } from './PrayedButton';
import { hasSectionKavanah, SectionKavanah } from './SectionKavanah';
import { SiddurRowView } from './SiddurRowView';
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


type Pending = { key: string; pending: true };
/** The kavanah note, lesson links and compass shown above a section's text. */
type Intro = { key: string; intro: SiddurSectionId };
type Item = ReaderRow | Pending | Intro;

/** Anchor to the first cell (not the list header) while the earlier prayers are put back. */
const ANCHOR = { minIndexForVisible: 0 } as const;

/** Services that can be marked as davened (XP and the joint streak). */
const PRAYER_SERVICES: readonly Service[] = ['shacharit', 'mincha', 'maariv'];
type ReaderSection = { key: string; resolved: ResolvedSection; special: boolean; data: Item[] };

type Props = {
  service: ServiceId;
  now: Date;
  /** Rows rendered before scrolling (tests render everything). */
  initialNumToRender?: number;
};

/** A weekday service with today's inserts, in the user's text style and layout. */
export function SiddurReader({ service, now, initialNumToRender = 12 }: Props) {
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
  const listRef = useRef<SectionList<Item, ReaderSection>>(null);
  const router = useRouter();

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

  // Jumping to a section starts the list at it: a virtualised list cannot scroll reliably to rows
  // it has not laid out yet, but the top of a fresh list is always right. `jumps` remounts the list
  // at the top; "Show the earlier prayers" puts back what comes before without moving the view.
  const [from, setFrom] = useState(0);
  const [jumps, setJumps] = useState(0);
  // Keeping the view in place (maintainVisibleContentPosition) is on only while the earlier
  // prayers are put back. Left on, the native list anchors to the pinned section header, whose
  // position is re-committed while scrolling, and pulls the view back to an earlier place.
  const [anchored, setAnchored] = useState(false);
  const frame = useRef<number | null>(null);
  const cancelFrame = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  };
  useEffect(() => cancelFrame, []);
  const jumpTo = (sectionIndex: number) => {
    cancelFrame();
    setAnchored(false);
    setFrom(sectionIndex);
    setJumps((n) => n + 1);
  };
  // Insert the earlier sections a frame after setting the anchor: the native list reads it
  // before mounting a change, so set in the same commit it would not hold the view.
  const showEarlier = () => {
    setAnchored(true);
    cancelFrame();
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      setFrom(0);
    });
  };
  const shown = useMemo(() => sections.slice(from), [sections, from]);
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
      <SectionList<Item, ReaderSection>
        testID="siddur-list"
        ref={listRef}
        key={jumps}
        sections={shown}
        keyExtractor={(item) => item.key}
        stickySectionHeadersEnabled
        initialNumToRender={initialNumToRender}
        // Keeps the view in place when the earlier prayers are put back above it, until the
        // reader scrolls on.
        maintainVisibleContentPosition={anchored ? ANCHOR : undefined}
        onScrollBeginDrag={anchored && from === 0 ? () => setAnchored(false) : undefined}
        // Heavy text rows: render in small batches and keep fewer screens mounted, so fast
        // scrolling stays smooth.
        windowSize={11}
        maxToRenderPerBatch={6}
        removeClippedSubviews={Platform.OS === 'android'}
        ListHeaderComponent={
          <View style={{ padding: spacing.md, gap: spacing.sm }}>
            {from > 0 ? (
              <Pressable
                testID="show-earlier"
                accessibilityRole="button"
                onPress={showEarlier}
                style={[chip, { alignSelf: 'center' }]}
              >
                <Text style={{ color: colors.primary, fontSize: font.sm, fontWeight: '600' }}>
                  {t('siddur.showEarlier')}
                </Text>
              </Pressable>
            ) : null}
            {location ? null : (
              <Text testID="siddur-no-location" style={{ color: colors.textMuted, fontSize: font.sm }}>
                {t('siddur.noLocation')}
              </Text>
            )}
          </View>
        }
        ListFooterComponent={prayer ? <PrayedButton service={prayer} /> : undefined}
        renderSectionHeader={({ section }) => (
          <View
            testID={`section-${section.key}`}
            style={{
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              backgroundColor: colors.background,
              borderBottomWidth: 1,
              borderColor: colors.border,
              borderStartWidth: section.special ? 3 : 0,
              borderStartColor: colors.accent,
            }}
          >
            <Text style={[styles.heading, { textAlign: 'center' }]}>
              {title(section.resolved)}
            </Text>
            {section.special ? (
              <Text style={{ color: colors.accent, fontSize: font.sm, textAlign: 'center' }}>
                {t('siddur.addedToday')}
              </Text>
            ) : null}
            {section.resolved.section.hebrewOnly && layout !== 'he' ? (
              <Text
                testID={`section-${section.key}-no-english`}
                style={{ color: colors.textMuted, fontSize: font.sm, textAlign: 'center' }}
              >
                {t('siddur.noEnglish')}
              </Text>
            ) : null}
          </View>
        )}
        renderItem={({ item }) =>
          'intro' in item ? (
            <SectionKavanah id={item.intro} lang={lang} notes={kavanahNotes} />
          ) : 'refuahLink' in item ? (
            <Text
              testID={`refuah-link-${item.refuahLink}`}
              accessibilityRole="link"
              onPress={() => router.push('/refuah-names')}
              style={{
                color: colors.primary,
                fontSize: font.sm,
                fontWeight: '600',
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs,
                textAlign: 'center',
              }}
            >
              {t(item.refuahLink === 'add' ? 'refuah.addLink' : 'refuah.editLink')}
            </Text>
          ) : 'pending' in item ? (
            <Text style={{ color: colors.textMuted, fontSize: font.sm, padding: spacing.md }}>
              {t('siddur.sectionPending')}
            </Text>
          ) : (
            <SiddurRowView row={item} layout={layout} styles={styles} wide={wide} />
          )
        }
      />
    </View>
  );
}
