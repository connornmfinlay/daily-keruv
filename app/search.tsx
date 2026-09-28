import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import {
  getSearchIndex,
  groupResults,
  resultSnippet,
  resultTitle,
  search,
  type SearchEntry,
  type SearchTarget,
  type SearchType,
} from '../src/lib/search';
import { useSettings } from '../src/state/settings';
import { useTheme } from '../src/theme/ThemeProvider';

const PREVIEW_COUNT = 5;

function hrefFor(target: SearchTarget): Href {
  switch (target.kind) {
    case 'mitzvah':
      return { pathname: '/mitzvah/[id]', params: { id: target.id } };
    case 'topic':
      return { pathname: '/topic/[section]/[id]', params: { section: target.section, id: target.id } };
    case 'guide':
      return '/guide';
    case 'holiday':
      return { pathname: '/topic/[section]/[id]', params: { section: 'holidays', id: target.id } };
    case 'lesson':
      return { pathname: '/kavanah/[lessonId]', params: { lessonId: target.id } };
    case 'parsha':
      return { pathname: '/parsha', params: { id: target.id } };
  }
}

/** One search box over the bundled guides, mitzvot, holidays, lessons and parsha recaps. */
export default function SearchScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Set<SearchType>>(new Set());
  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;

  // Built on first open, and again only if the tradition changes.
  const index = useMemo(() => getSearchIndex(tradition), [tradition]);
  const groups = useMemo(() => groupResults(search(index, query)), [index, query]);
  const searching = query.trim().length > 0;

  const toggle = (type: SearchType) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(type)) next.add(type);
      return next;
    });

  const tag = (entry: SearchEntry) =>
    entry.section && (entry.type === 'topic' || entry.type === 'question')
      ? ` · ${t(`search.section.${entry.section}`)}`
      : '';

  return (
    <ScrollView
      testID="search-screen"
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <TextInput
        testID="search-input"
        value={query}
        onChangeText={setQuery}
        placeholder={t('search.placeholder')}
        placeholderTextColor={theme.colors.textMuted}
        accessibilityLabel={t('search.title')}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
        style={{
          color: theme.colors.text,
          fontSize: theme.font.md,
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderWidth: 1,
          borderRadius: theme.radius.md,
          paddingVertical: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          ...dir,
        }}
      />

      {!searching ? (
        <Text testID="search-hint" style={{ color: theme.colors.textMuted, fontSize: theme.font.md, ...dir }}>
          {t('search.hint')}
        </Text>
      ) : groups.length === 0 ? (
        <Text testID="search-empty" style={{ color: theme.colors.text, fontSize: theme.font.md, ...dir }}>
          {t('search.empty', { query: query.trim() })}
        </Text>
      ) : (
        groups.map((group) => {
          const open = expanded.has(group.type);
          const shown = open ? group.results : group.results.slice(0, PREVIEW_COUNT);
          return (
            <View key={group.type} testID={`search-group-${group.type}`} style={{ gap: theme.spacing.sm }}>
              <Text
                accessibilityRole="header"
                style={{ color: theme.colors.accent, fontSize: theme.font.sm, fontWeight: '700', ...dir }}
              >
                {t(`search.types.${group.type}`)} ({group.results.length})
              </Text>
              {shown.map(({ entry }) => (
                <Pressable
                  key={entry.key}
                  testID={`search-result-${entry.key}`}
                  accessibilityRole="link"
                  onPress={() => router.push(hrefFor(entry.target))}
                  style={{
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderWidth: 1,
                    borderRadius: theme.radius.md,
                    padding: theme.spacing.md,
                    gap: theme.spacing.xs,
                  }}
                >
                  <Text style={{ color: theme.colors.text, fontSize: theme.font.md, fontWeight: '600', ...dir }}>
                    {resultTitle(entry, lang)}
                    <Text style={{ color: theme.colors.textMuted, fontWeight: '400' }}>{tag(entry)}</Text>
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, ...dir }}
                  >
                    {resultSnippet(entry, lang)}
                  </Text>
                </Pressable>
              ))}
              {group.results.length > PREVIEW_COUNT ? (
                <Pressable
                  testID={`search-more-${group.type}`}
                  accessibilityRole="button"
                  onPress={() => toggle(group.type)}
                  style={{ alignSelf: 'flex-start', paddingVertical: theme.spacing.xs }}
                >
                  <Text style={{ color: theme.colors.primary, fontSize: theme.font.md, fontWeight: '600' }}>
                    {open ? t('search.showLess') : t('search.showMore', { count: group.results.length })}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          );
        })
      )}

      <Text testID="search-note" style={{ color: theme.colors.textMuted, fontSize: theme.font.sm, ...dir }}>
        {t('search.note')}
      </Text>
    </ScrollView>
  );
}
