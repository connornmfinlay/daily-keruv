import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Card, CardText } from '../src/components/Card';
import { usePartnerName } from '../src/components/partnerName';
import { bookUnits, findBook, PARSHA_BOOK_ID, TORAH_VERSIONS } from '../src/content/books';
import { TANAKH_VERSIONS } from '../src/content/tanakh';
import {
  groupHighlights,
  highlightTarget,
  matchesHighlight,
  resolveAnchor,
  tanakhTitleOf,
  type Highlight,
} from '../src/lib/highlights';
import { audienceOf } from '../src/lib/sharedNotes';
import { audienceSummary, useOthersNotes } from '../src/components/sharedNoteHighlights';
import { useFriends } from '../src/state/friends';
import { findTanakhBook } from '../src/lib/tanakh';
import type { TextVersions } from '../src/services/textStore';
import { useHighlights } from '../src/state/highlights';
import { useSettings } from '../src/state/settings';
import { syncSharedNotesNow } from '../src/state/sharedNotes';
import { getTextStore } from '../src/state/textStore';
import { highlightSwatch } from '../src/theme/highlightColors';
import { useTheme } from '../src/theme/ThemeProvider';

/** The versions a reader loads for this highlight's unit, or null if the book is unknown. */
function versionsFor(bookId: string, ref: string): TextVersions | null {
  if (tanakhTitleOf(bookId) !== null) return { ...TANAKH_VERSIONS };
  if (bookId === PARSHA_BOOK_ID) return { ...TORAH_VERSIONS };
  const book = findBook(bookId);
  const unit = book ? bookUnits(book).find((u) => u.ref === ref) : undefined;
  return unit ? unit.versions : null;
}

const textKey = (h: Highlight) => `${h.bookId}|${h.anchor.ref}`;

/**
 * `/notes`: every highlight and note, grouped by book, newest first, with a search box.
 * Anchors are checked only against texts already on the device (never fetched), so a
 * highlight whose words are gone is marked "text changed". Notes others shared with me follow,
 * one card per person (read-only; pulled on open, never during a rest window).
 */
export default function NotesScreen() {
  const { theme, scheme } = useTheme();
  const { colors, spacing, font, radius } = theme;
  const { t } = useTranslation();
  const he = useSettings((s) => s.language) === 'he';
  const highlights = useHighlights((s) => s.highlights);
  const partnerName = usePartnerName();
  const friends = useFriends((s) => s.friends);
  const others = useOthersNotes();
  const [query, setQuery] = useState('');
  const [orphans, setOrphans] = useState<ReadonlySet<string>>(new Set());
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: he ? 'right' : 'left' } as const;

  useEffect(() => {
    void syncSharedNotesNow();
  }, []);

  useEffect(() => {
    let active = true;
    const store = getTextStore();
    const byText = new Map<string, Highlight[]>();
    for (const h of highlights) byText.set(textKey(h), [...(byText.get(textKey(h)) ?? []), h]);
    void Promise.all(
      [...byText.values()].map(async (list) => {
        const { bookId, anchor } = list[0];
        const versions = versionsFor(bookId, anchor.ref);
        if (!versions || !(await store.has({ ref: anchor.ref, versions }))) return [];
        const text = await store.get(anchor.ref, versions);
        return list
          .filter((h) => {
            const segments = h.anchor.lang === 'he' ? text.he : text.en;
            if (!segments.some((s) => s.trim())) return false; // Unknown: that language didn't load.
            const html = segments[h.anchor.segment];
            return !html || !resolveAnchor(h.anchor, html);
          })
          .map((h) => h.id);
      }),
    ).then(
      (ids) => active && setOrphans(new Set(ids.flat())),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [highlights]);

  const groups = useMemo(
    () => groupHighlights(highlights.filter((h) => matchesHighlight(h, query))).filter((g) => g.items.length),
    [highlights, query],
  );
  // "Shared with me", grouped by person.
  const fromPeople = useMemo(() => {
    const byAuthor = new Map<string, Highlight[]>();
    for (const h of others) {
      if (!matchesHighlight(h, query)) continue;
      byAuthor.set(h.authorId ?? '', [...(byAuthor.get(h.authorId ?? '') ?? []), h]);
    }
    return [...byAuthor.entries()].map(([authorId, items]) => ({ authorId, items, first: items[0] }));
  }, [others, query]);
  const personTitle = (h: Highlight) =>
    h.authorName
      ? t('notes.fromPartnerNamed', { name: h.authorName })
      : t(h.authorKind === 'friend' ? 'notes.fromFriend' : 'notes.fromPartner');

  const bookTitle = (bookId: string) => {
    const tanakh = tanakhTitleOf(bookId);
    if (tanakh !== null) {
      const b = findTanakhBook(tanakh);
      return b ? (he ? b.he : b.title) : tanakh;
    }
    if (bookId === PARSHA_BOOK_ID) return t('learn.parshaTitle');
    const book = findBook(bookId);
    return book ? (he ? book.titleHe : book.titleEn) : bookId;
  };

  return (
    <ScrollView
      testID="notes-screen"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingVertical: spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      {highlights.length === 0 && fromPeople.length === 0 ? (
        <Card title={t('notes.emptyTitle')} testID="notes-empty">
          <CardText muted>{t('notes.empty')}</CardText>
        </Card>
      ) : (
        <>
          <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.sm }}>
            <TextInput
              testID="notes-search"
              accessibilityLabel={t('notes.search')}
              placeholder={t('notes.search')}
              placeholderTextColor={colors.textMuted}
              value={query}
              onChangeText={setQuery}
              style={[
                {
                  padding: spacing.sm,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  color: colors.text,
                  fontSize: font.md,
                },
                dir,
              ]}
            />
          </View>
          {groups.length === 0 && fromPeople.length === 0 ? (
            <Text testID="notes-no-match" style={[{ color: colors.textMuted, fontSize: font.md, paddingHorizontal: spacing.md }, dir]}>
              {t('notes.noMatch')}
            </Text>
          ) : null}
          {groups.map((group) => (
            <Card key={group.bookId} title={bookTitle(group.bookId)} testID={`notes-group-${group.bookId}`}>
              {group.items.map((h) => (
                <Pressable
                  key={h.id}
                  testID={`notes-item-${h.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={t('notes.open', { quote: h.anchor.quote })}
                  onPress={() => router.push(highlightTarget(h))}
                  style={{ flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xs }}
                >
                  <View style={{ width: 4, borderRadius: 2, backgroundColor: highlightSwatch(h.color, scheme) }} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ color: colors.text, fontSize: font.md, textAlign: 'auto' }} numberOfLines={3}>
                      {h.anchor.quote}
                    </Text>
                    {h.note ? (
                      <Text style={{ color: colors.textMuted, fontSize: font.sm, textAlign: 'auto' }}>{h.note}</Text>
                    ) : null}
                    <Text style={[{ color: colors.textMuted, fontSize: font.sm }, dir]}>{h.anchor.ref}</Text>
                    {h.shared ? (
                      <Text testID={`notes-shared-${h.id}`} style={[{ color: colors.textMuted, fontSize: font.sm }, dir]}>
                        {audienceSummary(t, audienceOf(h), partnerName, friends)}
                      </Text>
                    ) : null}
                    {orphans.has(h.id) ? (
                      <Text testID={`notes-orphan-${h.id}`} style={[{ color: colors.danger, fontSize: font.sm }, dir]}>
                        {t('notes.textChanged')}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
            </Card>
          ))}
          {fromPeople.map((person) => (
            <Card
              key={person.authorId}
              title={personTitle(person.first)}
              testID={`notes-from-${person.first.authorKind === 'partner' ? 'partner' : person.authorId}`}
            >
              {person.items.map((h) => (
                <Pressable
                  key={h.id}
                  testID={`notes-partner-item-${h.sharedId}`}
                  accessibilityRole="button"
                  accessibilityLabel={t('notes.open', { quote: h.anchor.quote })}
                  onPress={() => router.push(highlightTarget(h))}
                  style={{ flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xs }}
                >
                  <View
                    style={{
                      width: 4,
                      borderRadius: 2,
                      borderWidth: 1,
                      borderStyle: 'dashed',
                      borderColor: highlightSwatch(h.color, scheme),
                    }}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ color: colors.text, fontSize: font.md, textAlign: 'auto' }} numberOfLines={3}>
                      {h.anchor.quote}
                    </Text>
                    {h.note ? (
                      <Text style={{ color: colors.textMuted, fontSize: font.sm, textAlign: 'auto' }}>{h.note}</Text>
                    ) : null}
                    <Text style={[{ color: colors.textMuted, fontSize: font.sm }, dir]}>
                      {bookTitle(h.bookId)} · {h.anchor.ref}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </Card>
          ))}
        </>
      )}
    </ScrollView>
  );
}
