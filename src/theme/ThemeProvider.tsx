import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useSettings } from '../state/settings';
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
};

// The preference lives in the persisted settings store, so it survives restarts.
export function ThemeProvider({ children }: Props) {
  const systemScheme = useColorScheme();
  const preference = useSettings((s) => s.themePref);
  const setPreference = useSettings((s) => s.setThemePref);
  const scheme = resolveScheme(preference, systemScheme);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: scheme === 'dark' ? darkTheme : lightTheme,
      scheme,
      preference,
      setPreference,
    }),
    [scheme, preference, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
