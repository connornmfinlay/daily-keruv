import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Text, View, type LayoutChangeEvent } from 'react-native';

import type { Tradition } from '../../lib/daily';
import {
  normalizeQuote,
  rangesForSegment,
  resolveAnchor,
  styledWords,
  type Audience,
  type Highlight,
  type HighlightColor,
  type HighlightLanguage,
  type HighlightSpan,
} from '../../lib/highlights';
import { filterRema, splitRema, type GlossPart } from '../../lib/reading';
import { audienceOf, canShareHighlight, canShareQuote, isAudienceEmpty } from '../../lib/sharedNotes';
import { parseSegment, stripCantillation, stripNikud, type RunStyle } from '../../lib/siddurText';
import type { ReadingTextStyle, ResolvedTextStyle } from '../../lib/textStyle';
import { useHighlights } from '../../state/highlights';
import { usePartner } from '../../state/partner';
import { useFriends } from '../../state/friends';
import { useOthersNotes } from '../sharedNoteHighlights';
import { highlightSwatch, highlightTint } from '../../theme/highlightColors';
import type { ResolvedScheme } from '../../theme/resolve';
import { useTheme } from '../../theme/ThemeProvider';
import { useReadingStyle } from '../useReadingStyle';
import { HighlightBar } from './HighlightBar';
import { NoteSheet, PartnerNoteSheet } from './NoteSheet';

/** Where this text sits in its unit, so highlights can be anchored to it. */
export type AnchorBase = {
  /** The unit's ref (e.g. "Genesis 1", "Berakhot 2a"). */
  ref: string;
  /** Index in the unit of the first segment shown (chunks start mid-unit). */
  segmentOffset: number;
  bookId: string;
};

type Props = {
  /** The chunk's segments; `en` may be empty (Hebrew only). */
  he: readonly string[];
  en: readonly string[];
  /** Mark (Ashkenazi) or hide (Sephardi) the Rema's glosses. */
  remaGlosses?: boolean;
  tradition: Tradition;
  /** Whose layout to use: Tanakh text or the other books (default). */
  context?: 'tanakh' | 'books';
  /** Optional label shown before each segment (e.g. verse numbers). */
  labels?: readonly string[];
  /** Turns on word-level highlighting and notes. */
  anchorBase?: AnchorBase;
  /** A segment (unit index) to report the layout of, and a highlight in it to pulse briefly. */
  focus?: { segment: number; highlightId?: string };
  /** The focused segment's y inside this component's parent, reported on every layout change. */
  onFocusLayout?: (y: number) => void;
};

/** Glow on/off steps (ms) for a focused highlight: a few pulses, or one steady glow with reduce-motion. */
const PULSE_STEPS: readonly [number, boolean][] = [[400, false], [550, true], [950, false], [1100, true], [1500, false]];
const STEADY_STEPS: readonly [number, boolean][] = [[1500, false]];

function runStyle(style: RunStyle, base: ReadingTextStyle, styles: ResolvedTextStyle): ReadingTextStyle {
  switch (style) {
    case 'bold':
      return { ...base, fontWeight: '700' };
    case 'instruction':
      return styles.instruction;
    case 'heading':
      return styles.heading;
    default:
      return base;
  }
}

type WordHandler = (segment: number, lang: HighlightLanguage, index: number, words: readonly string[]) => void;
type Range = { start: number; end: number };
type Selection = { segment: number; lang: HighlightLanguage; start: number; end: number | null; words: readonly string[] };
type Sheet =
  | { kind: 'new'; selection: Selection & { end: number } }
  | { kind: 'edit'; id: string }
  | { kind: 'partner'; id: string };

const NO_SPANS: HighlightSpan[] = [];

/** Painted spans per `${segment}:${lang}`, anchors re-resolved against today's text. */
function spansFor(
  highlights: readonly Highlight[], ref: string | undefined, offset: number, he: readonly string[], en: readonly string[],
): Map<string, HighlightSpan[]> {
  const map = new Map<string, HighlightSpan[]>();
  if (ref === undefined) return map;
  const resolved: Highlight[] = [];
  for (const h of highlights) {
    if (h.anchor.ref !== ref) continue;
    const html = (h.anchor.lang === 'he' ? he : en)[h.anchor.segment - offset];
    const range = html ? resolveAnchor(h.anchor, html) : null;
    if (range) resolved.push({ ...h, anchor: { ...h.anchor, ...range } });
  }
  for (const key of new Set(resolved.map((h) => `${h.anchor.segment}:${h.anchor.lang}`))) {
    const [segment, lang] = key.split(':');
    map.set(key, rangesForSegment(resolved, ref, Number(segment), lang as HighlightLanguage));
  }
  return map;
}

type RemaBoxProps = { children: ReactNode; styles: ResolvedTextStyle };

function RemaBox({ children, styles }: RemaBoxProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <View
      testID="rema-gloss"
      style={{
        borderStartWidth: 3,
        borderColor: theme.colors.accent,
        paddingStart: theme.spacing.sm,
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.sm,
      }}
    >
      <Text style={styles.instruction}>{t('learn.rema')}</Text>
      {children}
    </View>
  );
}

type WordSegmentProps = {
  html: string;
  lang: HighlightLanguage;
  segment: number;
  remaGlosses?: boolean;
  tradition: Tradition;
  nikud: boolean;
  styles: ResolvedTextStyle;
  scheme: ResolvedScheme;
  underline: string;
  spans: HighlightSpan[];
  /** The partner's shared notes here: outlined, read-only. */
  partnerSpans: HighlightSpan[];
  selection: Range | null;
  /** A highlight (own or partner) glowing right now, if it is in this segment. */
  pulseId: string | null;
  onPress: WordHandler;
  onLongPress: WordHandler;
  onNote: (id: string) => void;
  onPartnerNote: (id: string) => void;
};

/** One segment in one language, word by word, with highlights painted and a pending selection marked. */
const WordSegment = memo(function WordSegment({
  html, lang, segment, remaGlosses, tradition, nikud, styles, scheme, underline, spans, partnerSpans, selection,
  pulseId, onPress, onLongPress, onNote, onPartnerNote,
}: WordSegmentProps) {
  const { t } = useTranslation();
  // Tokenise once per segment text, not on every render.
  const model = useMemo(() => {
    const all: GlossPart[] = remaGlosses ? splitRema(html, lang) : [{ text: html, rema: false }];
    const parts: (GlossPart & ReturnType<typeof styledWords> & { offset: number })[] = [];
    for (const part of all) {
      const prev = parts[parts.length - 1];
      parts.push({ ...part, ...styledWords(part.text, lang), offset: prev ? prev.offset + prev.words.length : 0 });
    }
    const kept = remaGlosses && tradition === 'sephardi' ? parts.filter((p) => !p.rema) : parts;
    const texts = parts.flatMap((p) => p.words.map((w) => w.pieces.map((x) => x.text).join('')));
    return { parts: kept, texts };
  }, [html, lang, remaGlosses, tradition]);

  const base = lang === 'he' ? styles.he : styles.en;
  const show = (s: string) => (lang === 'he' ? (nikud ? stripCantillation(s) : stripNikud(s)) : s);
  const spanAt = (i: number) => spans.find((s) => s.start <= i && s.end >= i);
  const partnerAt = (i: number) => partnerSpans.find((s) => s.start <= i && s.end >= i);
  const selected = (i: number) =>
    !!selection && i >= Math.min(selection.start, selection.end) && i <= Math.max(selection.start, selection.end);

  return model.parts.map((part, p) => {
    const body = (
      <Text key={`${lang}${p}`} style={base}>
        {part.lead}
        {part.words.map((w) => {
          const i = part.offset + w.index;
          const span = spanAt(i);
          const next = spanAt(i + 1);
          const tint = span ? { backgroundColor: highlightTint(span.highlight.color, scheme) } : null;
          const partner = partnerAt(i);
          const outline = partner
            ? ({
                textDecorationLine: 'underline',
                textDecorationStyle: 'dashed',
                textDecorationColor: highlightSwatch(partner.highlight.color, scheme),
              } as const)
            : null;
          const glowing = [span, partner].find((s) => s && s.highlight.id === pulseId);
          const glow = glowing
            ? ({
                backgroundColor: highlightTint(glowing.highlight.color, scheme),
                textShadowColor: highlightSwatch(glowing.highlight.color, scheme),
                textShadowRadius: 8,
                textShadowOffset: { width: 0, height: 0 },
              } as const)
            : null;
          const mark = selected(i)
            ? ({ textDecorationLine: 'underline', textDecorationStyle: 'solid', textDecorationColor: underline } as const)
            : outline;
          const partnerMark = partner?.highlight.note && i === partner.end;
          const joined = span && next === span && i < span.end;
          const noteMark = span?.highlight.note && i === span.end;
          return [
            <Text
              key={i}
              testID={`word-${segment}-${lang}-${i}`}
              onPress={() => onPress(segment, lang, i, model.texts)}
              onLongPress={() => onLongPress(segment, lang, i, model.texts)}
              style={[tint, glow, mark]}
            >
              {w.pieces.map((piece, k) => (
                <Text key={k} style={runStyle(piece.style, base, styles)}>
                  {show(piece.text)}
                </Text>
              ))}
            </Text>,
            noteMark ? (
              <Text
                key={`n${i}`}
                testID={`note-marker-${span.highlight.id}`}
                accessibilityRole="button"
                accessibilityLabel={t('highlights.openNote')}
                onPress={() => onNote(span.highlight.id)}
              >
                {' ✎'}
              </Text>
            ) : null,
            partnerMark ? (
              <Text
                key={`p${i}`}
                testID={`partner-note-marker-${partner.highlight.sharedId}`}
                accessibilityRole="button"
                accessibilityLabel={
                  partner.highlight.authorName
                    ? t('highlights.openNoteOf', { name: partner.highlight.authorName })
                    : t(partner.highlight.authorKind === 'friend' ? 'highlights.openFriendNote' : 'highlights.openPartnerNote')
                }
                onPress={() => onPartnerNote(partner.highlight.id)}
                style={{ color: highlightSwatch(partner.highlight.color, scheme) }}
              >
                {' ❝'}
              </Text>
            ) : null,
            w.after ? (
              <Text key={`s${i}`} style={joined ? tint : null}>
                {w.after}
              </Text>
            ) : null,
          ];
        })}
      </Text>
    );
    return part.rema ? (
      <RemaBox key={`${lang}${p}`} styles={styles}>
        {body}
      </RemaBox>
    ) : (
      body
    );
  });
});

/**
 * One chunk of a book in the user's reading styles: a single column, Hebrew and/or English by
 * the layout preference (Hebrew only / English only / both, segment by segment). With an
 * `anchorBase`, words can be highlighted (long-press a word, tap the last) and noted.
 */
export function ReadingText({ he, en, remaGlosses, tradition, context = 'books', labels, anchorBase, focus, onFocusLayout }: Props) {
  const { theme, scheme } = useTheme();
  const { t } = useTranslation();
  const { prefs, layout, styles: rawStyles } = useReadingStyle(context);
  const stylesKey = JSON.stringify(rawStyles);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const styles = useMemo(() => rawStyles, [stylesKey]);
  const hasHe = he.some((s) => s.trim());
  const hasEn = en.some((s) => s.trim());
  const hebrewOnly = layout === 'he' || layout === 'heEnInstructions';
  const showHe = layout !== 'en' || !hasEn;
  const showEn = hasEn && (!hebrewOnly || !hasHe);
  const heText = (s: string) => (prefs.nikud ? stripCantillation(s) : stripNikud(s));

  const ref = anchorBase?.ref;
  const offset = anchorBase?.segmentOffset ?? 0;
  const all = useHighlights((s) => s.highlights);
  const addHighlight = useHighlights((s) => s.add);
  const updateHighlight = useHighlights((s) => s.update);
  const removeHighlight = useHighlights((s) => s.remove);
  const setAudience = useHighlights((s) => s.setAudience);
  const paired = usePartner((s) => s.paired);
  const friends = useFriends((s) => s.friends);
  const canShare = paired || friends.length > 0;
  // Notes others shared with me (the server only sends what I may see).
  const partnerHighlights = useOthersNotes();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [crossHint, setCrossHint] = useState(false);
  const [sheet, setSheet] = useState<Sheet | null>(null);

  /** Painted spans per `${segment}:${lang}`, anchors re-resolved against today's text. */
  const spansByKey = useMemo(() => spansFor(all, ref, offset, he, en), [all, ref, offset, he, en]);
  const partnerSpansByKey = useMemo(
    () => spansFor(partnerHighlights, ref, offset, he, en),
    [partnerHighlights, ref, offset, he, en],
  );

  // Report the focused segment's y (its own y plus ours) whenever either layout changes.
  const rootY = useRef<number | null>(null);
  const focusY = useRef<number | null>(null);
  const report = () => {
    if (rootY.current !== null && focusY.current !== null) onFocusLayout?.(rootY.current + focusY.current);
  };
  const onRootLayout = (e: LayoutChangeEvent) => {
    rootY.current = e.nativeEvent.layout.y;
    report();
  };
  const onSegmentLayout = (e: LayoutChangeEvent) => {
    focusY.current = e.nativeEvent.layout.y;
    report();
  };

  // A focused highlight glows for about 1.5 s: pulsing, or steady with reduce-motion.
  const pulseTarget = focus?.highlightId ?? null;
  const [pulsing, setPulsing] = useState(pulseTarget !== null);
  useEffect(() => {
    if (!pulseTarget) return;
    let live = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = (reduce: boolean) => {
      if (!live) return;
      for (const [ms, on] of reduce ? STEADY_STEPS : PULSE_STEPS) timers.push(setTimeout(() => setPulsing(on), ms));
    };
    AccessibilityInfo.isReduceMotionEnabled().then(run, () => run(false));
    return () => {
      live = false;
      timers.forEach(clearTimeout);
    };
  }, [pulseTarget]);

  // Latest values for the stable word handlers below (stable so segments stay memoised).
  const selectionRef = useRef(selection);
  const spansRef = useRef(spansByKey);
  const partnerSpansRef = useRef(partnerSpansByKey);
  useLayoutEffect(() => {
    selectionRef.current = selection;
    spansRef.current = spansByKey;
    partnerSpansRef.current = partnerSpansByKey;
  });

  const onLongPress = useCallback<WordHandler>((segment, lang, index, words) => {
    setSelection({ segment, lang, start: index, end: null, words });
    setCrossHint(false);
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const onPress = useCallback<WordHandler>((segment, lang, index) => {
    const sel = selectionRef.current;
    if (sel) {
      if (sel.end !== null) return;
      if (sel.segment === segment && sel.lang === lang) {
        setSelection({ ...sel, end: index });
        setCrossHint(false);
      } else {
        setCrossHint(true);
      }
      return;
    }
    const span = spansRef.current.get(`${segment}:${lang}`)?.find((s) => s.start <= index && s.end >= index);
    if (span) {
      setSheet({ kind: 'edit', id: span.highlight.id });
      return;
    }
    const theirs = partnerSpansRef.current.get(`${segment}:${lang}`)?.find((s) => s.start <= index && s.end >= index);
    if (theirs) setSheet({ kind: 'partner', id: theirs.highlight.id });
  }, []);

  const onNote = useCallback((id: string) => setSheet({ kind: 'edit', id }), []);
  const onPartnerNote = useCallback((id: string) => setSheet({ kind: 'partner', id }), []);

  const bounds = (sel: Selection) => {
    const end = sel.end ?? sel.start;
    return { start: Math.min(sel.start, end), end: Math.max(sel.start, end) };
  };
  const create = (sel: Selection, color: HighlightColor, note?: string, audience?: Audience) => {
    if (!anchorBase) return;
    const { start, end } = bounds(sel);
    const id = addHighlight({
      anchor: { ref: anchorBase.ref, segment: sel.segment, lang: sel.lang, start, end, quote: sel.words.slice(start, end + 1).join(' ') },
      color,
      note: note || undefined,
      bookId: anchorBase.bookId,
    });
    if (audience && !isAudienceEmpty(audience)) setAudience(id, audience);
  };
  const quoteOf = (sel: Selection) => {
    const { start, end } = bounds(sel);
    return sel.words.slice(start, end + 1).join(' ');
  };

  const renderPart = (part: GlossPart, lang: 'he' | 'en', key: string) => {
    const base = lang === 'he' ? styles.he : styles.en;
    const seg = parseSegment(part.text, lang);
    const body = (
      <Text key={key} style={base}>
        {seg.runs.map((r, i) => (
          <Text key={i} style={runStyle(r.style, base, styles)}>
            {lang === 'he' ? heText(r.text) : r.text}
          </Text>
        ))}
      </Text>
    );
    if (!part.rema) return body;
    return (
      <RemaBox key={key} styles={styles}>
        {body}
      </RemaBox>
    );
  };
  const parts = (segment: string, lang: 'he' | 'en'): GlossPart[] =>
    remaGlosses ? filterRema(splitRema(segment, lang), tradition) : [{ text: segment, rema: false }];

  const renderSegment = (html: string, lang: HighlightLanguage, i: number) => {
    if (!anchorBase) return parts(html, lang).map((p, j) => renderPart(p, lang, `${lang}${j}`));
    const segment = offset + i;
    const sel = selection && selection.segment === segment && selection.lang === lang ? selection : null;
    return (
      <WordSegment
        key={lang}
        html={html}
        lang={lang}
        segment={segment}
        remaGlosses={remaGlosses}
        tradition={tradition}
        nikud={prefs.nikud}
        styles={styles}
        scheme={scheme}
        underline={theme.colors.primary}
        spans={spansByKey.get(`${segment}:${lang}`) ?? NO_SPANS}
        partnerSpans={partnerSpansByKey.get(`${segment}:${lang}`) ?? NO_SPANS}
        selection={sel ? { start: sel.start, end: sel.end ?? sel.start } : null}
        pulseId={pulsing && focus?.segment === segment ? pulseTarget : null}
        onPress={onPress}
        onLongPress={onLongPress}
        onNote={onNote}
        onPartnerNote={onPartnerNote}
      />
    );
  };

  const editing = sheet?.kind === 'edit' ? all.find((h) => h.id === sheet.id) : undefined;
  const theirs = sheet?.kind === 'partner' ? partnerHighlights.find((h) => h.id === sheet.id) : undefined;
  const count = Math.max(he.length, en.length);
  return (
    <View testID="reading-text" onLayout={onFocusLayout ? onRootLayout : undefined} style={{ gap: theme.spacing.md }}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          testID={focus?.segment === offset + i ? 'reading-focus' : undefined}
          onLayout={onFocusLayout && focus?.segment === offset + i ? onSegmentLayout : undefined}
          style={{ gap: theme.spacing.xs }}
        >
          {labels?.[i] ? (
            <Text testID="reading-label" style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, fontWeight: '600' }}>
              {labels[i]}
            </Text>
          ) : null}
          {showHe && he[i] ? renderSegment(he[i], 'he', i) : null}
          {showEn && en[i] ? renderSegment(en[i], 'en', i) : null}
          {selection && selection.segment === offset + i ? (
            <HighlightBar
              hint={
                crossHint ? t('highlights.oneSegment') : selection.end === null ? t('highlights.pickEnd') : null
              }
              onColor={(color) => {
                create(selection, color);
                setSelection(null);
                Haptics.selectionAsync().catch(() => {});
              }}
              onNote={() => setSheet({ kind: 'new', selection: { ...selection, end: selection.end ?? selection.start } })}
              onCancel={() => setSelection(null)}
            />
          ) : null}
        </View>
      ))}
      {sheet?.kind === 'new' ? (
        <NoteSheet
          key="new"
          quote={quoteOf(sheet.selection)}
          initialColor="gold"
          canShare={canShare}
          canPartner={paired}
          friends={friends}
          shareTooLong={!canShareQuote(normalizeQuote(quoteOf(sheet.selection)))}
          onCancel={() => setSheet(null)}
          onSave={({ note, color, audience }) => {
            create(sheet.selection, color, note, audience);
            setSheet(null);
            setSelection(null);
          }}
        />
      ) : null}
      {editing ? (
        <NoteSheet
          key={editing.id}
          quote={editing.anchor.quote}
          initialNote={editing.note}
          initialColor={editing.color}
          canShare={canShare}
          canPartner={paired}
          friends={friends}
          shareTooLong={!canShareHighlight(editing)}
          initialAudience={audienceOf(editing)}
          onCancel={() => setSheet(null)}
          onSave={({ note, color, audience }) => {
            // Unshare before a private edit, share after it: only the final note is ever sent.
            const priv = isAudienceEmpty(audience);
            if (priv) setAudience(editing.id, audience);
            updateHighlight(editing.id, { note: note || undefined, color });
            if (!priv) setAudience(editing.id, audience);
            setSheet(null);
          }}
          onDelete={() => {
            removeHighlight(editing.id);
            setSheet(null);
          }}
        />
      ) : null}
      {theirs ? (
        <PartnerNoteSheet
          quote={theirs.anchor.quote}
          note={theirs.note}
          name={theirs.authorName}
          kind={theirs.authorKind}
          onClose={() => setSheet(null)}
        />
      ) : null}
    </View>
  );
}
