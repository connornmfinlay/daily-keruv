export type ThemeColors = {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  /** Jerusalem gold */
  accent: string;
  success: string;
  danger: string;
  border: string;
};

export type Theme = {
  colors: ThemeColors;
  spacing: { xs: number; sm: number; md: number; lg: number; xl: number };
  radius: { sm: number; md: number; lg: number; pill: number };
  font: { sm: number; md: number; lg: number; xl: number; xxl: number };
};

const spacing: Theme['spacing'] = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
const radius: Theme['radius'] = { sm: 6, md: 12, lg: 20, pill: 999 };
const font: Theme['font'] = { sm: 13, md: 16, lg: 20, xl: 26, xxl: 34 };

/** Light: a sunny day over the Jerusalem hills. */
export const lightTheme: Theme = {
  colors: {
    background: '#FFFDF8',
    surface: '#FFFFFF',
    surfaceAlt: '#F4EBD9',
    text: '#1E2433',
    textMuted: '#5F5B52',
    primary: '#0038B8',
    primaryText: '#FFFFFF',
    accent: '#D4A21A',
    success: '#2E7D32',
    danger: '#C62828',
    border: '#E6DCC7',
  },
  spacing,
  radius,
  font,
};

/** Dark: Jerusalem at night, deep blue sky, warm lit stone, gold accents. */
export const darkTheme: Theme = {
  colors: {
    background: '#0B1633',
    surface: '#13224A',
    surfaceAlt: '#3A3124',
    text: '#F5EBD7',
    textMuted: '#B9B09E',
    primary: '#6F9BFF',
    primaryText: '#0B1633',
    accent: '#E8B84A',
    success: '#6BC06F',
    danger: '#EF6B6B',
    border: '#2A3A68',
  },
  spacing,
  radius,
  font,
};
