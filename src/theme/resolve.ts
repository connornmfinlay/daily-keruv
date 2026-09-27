export type ColorSchemePreference = 'system' | 'light' | 'dark';
export type ResolvedScheme = 'light' | 'dark';

/** Resolve the user's preference against the OS scheme. Unknown system schemes fall back to light. */
export function resolveScheme(
  pref: ColorSchemePreference,
  systemScheme: string | null | undefined,
): ResolvedScheme {
  if (pref !== 'system') return pref;
  return systemScheme === 'dark' ? 'dark' : 'light';
}
