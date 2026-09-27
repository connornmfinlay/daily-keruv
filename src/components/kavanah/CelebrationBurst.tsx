import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';

const PIECES = 18;

/** A one-shot confetti-like burst of gold, blue and white pieces from the centre. */
export function CelebrationBurst({ size = 220 }: { size?: number }) {
  const { colors } = useTheme().theme;
  const [t] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const anim = Animated.timing(t, {
      toValue: 1,
      duration: 1100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [t]);

  const palette = [colors.accent, colors.primary, colors.surfaceAlt];
  return (
    <View
      testID="celebration-burst"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', direction: 'ltr' }}
    >
      {Array.from({ length: PIECES }, (_, i) => {
        const angle = (i / PIECES) * 2 * Math.PI;
        const dist = size * (0.32 + 0.14 * (i % 3));
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              width: i % 2 ? 8 : 10,
              height: i % 2 ? 14 : 10,
              borderRadius: i % 2 ? 2 : 5,
              backgroundColor: palette[i % palette.length],
              opacity: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * dist] }) },
                { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * dist] }) },
                { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(i % 2 ? 1 : -1) * 270}deg`] }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}
