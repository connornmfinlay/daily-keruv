import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { PATHS } from '../../lib/kavanah';
import { isAmidahStart, kavanahNoteFor, lessonsForSection } from '../../lib/kavanahNotes';
import type { SiddurSectionId } from '../../lib/siddur';
import type { Language } from '../../i18n/locale';
import { useSiddurNotes } from '../../state/siddurNotes';
import { useTheme } from '../../theme/ThemeProvider';

const sectionLessons = (id: SiddurSectionId) => PATHS.flatMap((p) => lessonsForSection(p, id));

const hasNotes = (id: SiddurSectionId) =>
  !!kavanahNoteFor(id) || sectionLessons(id).length > 0;

/**
 * Whether a section has anything to show above its text (note, lessons or compass). With
 * `notes` off (the kavanah notes text-style option) only the Amidah's compass button is left.
 */
export function hasSectionKavanah(id: SiddurSectionId, notes = true): boolean {
  return (notes && hasNotes(id)) || isAmidahStart(id);
}

type Props = { id: SiddurSectionId; lang: Language; notes?: boolean };

/** Collapsible kavanah note and related lessons for a section; a compass button at the Amidah. */
export function SectionKavanah({ id, lang, notes = true }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing, font, radius } = theme;
  const collapsed = useSiddurNotes((s) => s.collapsed.includes(id));
  const toggle = useSiddurNotes((s) => s.toggle);
  const note = notes ? kavanahNoteFor(id) : undefined;
  const lessons = notes ? sectionLessons(id) : [];
  const he = lang === 'he';

  return (
    <View testID={`kavanah-${id}`} style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.sm }}>
      {note || lessons.length ? (
        <View
          style={{
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            borderStartWidth: 3,
            borderStartColor: colors.accent,
            backgroundColor: colors.surfaceAlt,
            padding: spacing.sm,
            gap: spacing.xs,
          }}
        >
          <Pressable
            testID={`kavanah-toggle-${id}`}
            accessibilityRole="button"
            accessibilityState={{ expanded: !collapsed }}
            accessibilityLabel={t(collapsed ? 'siddur.kavanah.show' : 'siddur.kavanah.hide')}
            onPress={() => toggle(id)}
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <Text style={{ color: colors.primary, fontSize: font.sm, fontWeight: '700' }}>
              {t('siddur.kavanah.title')}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: font.sm }}>{collapsed ? '▸' : '▾'}</Text>
          </Pressable>
          {collapsed ? null : (
            <View testID={`kavanah-body-${id}`} style={{ gap: spacing.xs }}>
              {note ? (
                <>
                  <Text style={{ color: colors.text, fontSize: font.sm, lineHeight: font.sm * 1.5 }}>
                    {he ? note.he : note.en}
                  </Text>
                  {note.source ? (
                    <Text style={{ color: colors.textMuted, fontSize: font.sm, fontStyle: 'italic' }}>
                      {t('siddur.kavanah.source', { source: he ? note.source.he : note.source.en })}
                    </Text>
                  ) : null}
                </>
              ) : null}
              {lessons.length ? (
                <Text style={{ color: colors.textMuted, fontSize: font.sm }}>{t('siddur.kavanah.lessons')}</Text>
              ) : null}
              {lessons.map((l) => (
                <Pressable
                  key={l.id}
                  testID={`kavanah-lesson-${l.id}`}
                  accessibilityRole="link"
                  onPress={() => router.push({ pathname: '/kavanah/[lessonId]', params: { lessonId: l.id } })}
                >
                  <Text style={{ color: colors.primary, fontSize: font.sm, textDecorationLine: 'underline' }}>
                    {he ? l.titleHe : l.titleEn}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ) : null}
      {isAmidahStart(id) ? (
        <Pressable
          testID="face-jerusalem"
          accessibilityRole="button"
          onPress={() => router.push('/compass')}
          style={{
            alignSelf: 'center',
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: colors.accent,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm,
          }}
        >
          <Text style={{ color: colors.primary, fontSize: font.md, fontWeight: '600' }}>
            {t('siddur.kavanah.faceJerusalem')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
