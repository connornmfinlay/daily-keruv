import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { FamilyGuide } from '../../src/components/FamilyGuide';
import { HolidaysGuide } from '../../src/components/HolidaysGuide';
import { KashrutGuide } from '../../src/components/KashrutGuide';
import { ShabbatGuide } from '../../src/components/ShabbatGuide';
import { useTheme } from '../../src/theme/ThemeProvider';

const SECTIONS = ['shabbat', 'kashrut', 'holidays', 'family'] as const;

/** One tab for the guides, with a switch between Shabbat, Kashrut, Holidays and Family. */
export default function GuideTab() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, font, radius } = theme;
  const [section, setSection] = useState<(typeof SECTIONS)[number]>('shabbat');

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          margin: spacing.md,
          marginBottom: 0,
          padding: 3,
          borderRadius: radius.pill,
          backgroundColor: colors.surfaceAlt,
        }}
      >
        {SECTIONS.map((id) => {
          const on = id === section;
          return (
            <Pressable
              key={id}
              testID={`guide-switch-${id}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setSection(id)}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: spacing.sm,
                borderRadius: radius.pill,
                backgroundColor: on ? colors.surface : 'transparent',
              }}
            >
              <Text
                style={{
                  color: on ? colors.primary : colors.textMuted,
                  fontSize: font.md,
                  fontWeight: '600',
                }}
              >
                {id === 'holidays' ? t('holidays.tab') : id === 'family' ? t('family.tab') : t(`tabs.${id}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {section === 'shabbat' ? (
        <ShabbatGuide />
      ) : section === 'kashrut' ? (
        <KashrutGuide />
      ) : section === 'holidays' ? (
        <HolidaysGuide />
      ) : (
        <FamilyGuide />
      )}
    </View>
  );
}
