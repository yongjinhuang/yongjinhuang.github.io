export const COLOR_SCHEME_NAMES = [
  'amber',
  'aurora',
  'sunset',
  'ocean',
  'violet',
  'rose',
  'cyan',
  'indigo',
  'lime',
  'orange',
  'fuchsia',
  'slate',
] as const;

export type ColorSchemeName = (typeof COLOR_SCHEME_NAMES)[number];

export const SCHEME_DISPLAY_COLORS: Record<ColorSchemeName, string> = {
  amber: '#d97706',
  aurora: '#059669',
  sunset: '#dc2626',
  ocean: '#2563eb',
  violet: '#7c3aed',
  rose: '#e11d48',
  cyan: '#0891b2',
  indigo: '#4f46e5',
  lime: '#65a30d',
  orange: '#ea580c',
  fuchsia: '#c026d3',
  slate: '#475569',
};

export const SCHEME_DARK_COLORS: Record<ColorSchemeName, string> = {
  amber: '#fbbf24',
  aurora: '#34d399',
  sunset: '#f87171',
  ocean: '#60a5fa',
  violet: '#a78bfa',
  rose: '#fb7185',
  cyan: '#22d3ee',
  indigo: '#818cf8',
  lime: '#a3e635',
  orange: '#fb923c',
  fuchsia: '#e879f9',
  slate: '#94a3b8',
};

export const STORAGE_KEY = 'color-scheme-override';
export const THEME_STORAGE_KEY = 'theme';
export const THEME_MEDIA_QUERY = '(prefers-color-scheme: dark)';
export const DEFAULT_THEME = 'dark';
