import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { getMitzvahOfDay, type Mitzvah, type MitzvahCategory } from '../src/lib/daily';
import { allMitzvot, filterMitzvot, groupMitzvot, MITZVAH_CATEGORIES } from '../src/lib/mitzvot';
import { civilDay } from '../src/lib/time';
import { useSettings } from '../src/state/settings';
import { useTheme } from '../src/theme/ThemeProvider';

/** Browsable list of all mitzvot, grouped by category, with today's mitzvah first. */
export default function MitzvotScreen() {
  const { theme } = useTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const lang = useSettings((s) => s.language);
  const tradition = useSettings((s) => s.tradition);
  const timeZone = useSettings((s) => s.location?.timeZone);
  const he = lang === 'he';
  const dir = { writingDirection: he ? 'rtl' : 'ltr', textAlign: 'auto' } as const;
  const [category, setCategory] = useState<MitzvahCategory | null>(null);
  const [query, setQuery] = useState('');

  const today = getMitzvahOfDay(civilDay(new Date(), timeZone), tradition);
  const filtered = useMemo(() => filterMitzvot(allMitzvot(), category, query), [category, query]);
  const groups = groupMitzvot(filtered);
  const showToday = filtered.some((m) => m.id === today.id);

  const open = (id: string) => router.push({ pathname: '/mitzvah/[id]', params: { id } });

  const row = (m: Mitzvah, testID: string, highlight = false) => (
    <Pressable
      key={testID}
      testID={testID}
      accessibilityRole="button"
      onPress={() => open(m.id)}
      style={{
        backgroundColor: highlight ? colors.primary : colors.surface,
        borderColor: highlight ? colors.primary : colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.md,
        padding: theme.spacing.md,
        gap: theme.spacing.xs,
      }}
    >
      {highlight ? (
        <Text style={{ color: colors.primaryText, fontSize: theme.font.sm, fontWeight: '700', ...dir }}>
          {t('mitzvot.today')}
        </Text>
      ) : null}
      <Text style={{ color: highlight ? colors.primaryText : colors.text, fontSize: theme.font.md, fontWeight: '600', ...dir }}>
        {he ? m.titleHe : m.titleEn}
      </Text>
      <Text numberOfLines={1} style={{ color: highlight ? colors.primaryText : colors.textMuted, fontSize: theme.font.sm, ...dir }}>
        {he ? m.summaryHe : m.summaryEn}
      </Text>
    </Pressable>
  );

  const chip = (id: string, label: string, value: MitzvahCategory | null) => {
    const selected = category === value;
    return (
      <Pressable
        key={id}
        testID={id}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() => setCategory(value)}
        style={{
          paddingVertical: theme.spacing.xs,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          borderColor: colors.primary,
          backgroundColor: selected ? colors.primary : 'transparent',
        }}
      >
        <Text style={{ color: selected ? colors.primaryText : colors.primary, fontWeight: '600', fontSize: theme.font.sm }}>
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      testID="mitzvot-screen"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.md }}
    >
      <TextInput
        testID="mitzvot-search"
        value={query}
        onChangeText={setQuery}
        placeholder={t('mitzvot.search')}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={t('mitzvot.search')}
        style={{
          color: colors.text,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: theme.radius.md,
          padding: theme.spacing.md,
          fontSize: theme.font.md,
          ...dir,
        }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {chip('mitzvot-chip-all', t('mitzvot.all'), null)}
        {MITZVAH_CATEGORIES.map((c) => chip(`mitzvot-chip-${c}`, t(`mitzvot.cat.${c}`), c))}
      </View>
      {showToday ? row(today, 'mitzvot-today', true) : null}
      {groups.map((g) => (
        <View key={g.category} testID={`mitzvot-group-${g.category}`} style={{ gap: theme.spacing.sm }}>
          <Text accessibilityRole="header" style={{ color: colors.text, fontSize: theme.font.lg, fontWeight: '700', ...dir }}>
            {t(`mitzvot.cat.${g.category}`)}
          </Text>
          {g.items.map((m) => row(m, `mitzvot-row-${m.id}`))}
        </View>
      ))}
      {groups.length === 0 ? (
        <Text testID="mitzvot-empty" style={{ color: colors.textMuted, fontSize: theme.font.md, ...dir }}>
          {t('mitzvot.empty')}
        </Text>
      ) : null}
    </ScrollView>
  );
}
