import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { resolveScheme, type ColorSchemePreference, type ResolvedScheme } from './resolve';
import { darkTheme, lightTheme, type Theme } from './tokens';

type ThemeContextValue = {
  theme: Theme;
  scheme: ResolvedScheme;
  preference: ColorSchemePreference;
  setPreference: (pref: ColorSchemePreference) => void;
};

// Default lets components render (e.g. in isolated tests) without a provider.
const ThemeContext = createContext<ThemeContextValue>({
  theme: lightTheme,
  scheme: 'light',
  preference: 'system',
  setPreference: () => {},
});

type Props = {
  children: ReactNode;
  initialPreference?: ColorSchemePreference;
};

export function ThemeProvider({ children, initialPreference = 'system' }: Props) {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ColorSchemePreference>(initialPreference);
  const scheme = resolveScheme(preference, systemScheme);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: scheme === 'dark' ? darkTheme : lightTheme,
      scheme,
      preference,
      setPreference,
    }),
    [scheme, preference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
