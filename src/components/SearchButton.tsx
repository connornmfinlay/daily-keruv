import { useTranslation } from 'react-i18next';
import { Pressable, type PressableProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';

// Material Design "search" magnifier (Apache 2.0).
const MAGNIFIER =
  'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z';

/** Small round search button for the Home header; wrap in `<Link href="/search" asChild>`. */
export function SearchButton(props: PressableProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <Pressable
      testID="home-search-button"
      accessibilityRole="button"
      accessibilityLabel={t('search.open')}
      hitSlop={8}
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        borderColor: theme.colors.accent,
        backgroundColor: theme.colors.surface,
      }}
      {...props}
    >
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path d={MAGNIFIER} fill={theme.colors.primary} />
      </Svg>
    </Pressable>
  );
}
