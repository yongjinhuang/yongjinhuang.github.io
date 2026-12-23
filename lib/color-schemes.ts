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

export const AUTO_ROTATION_SCHEMES = [
  'amber',
  'ocean',
  'aurora',
  'slate',
  'cyan',
  'sunset',
  'rose',
  'orange',
] as const satisfies readonly ColorSchemeName[];

export const SCHEME_DISPLAY_COLORS: Record<ColorSchemeName, string> = {
  amber: '#d97706',
  aurora: '#047857',
  sunset: '#dc2626',
  ocean: '#2563eb',
  violet: '#7c3aed',
  rose: '#e11d48',
  cyan: '#0e7490',
  indigo: '#4f46e5',
  lime: '#65a30d',
  orange: '#c2410c',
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

export const SCHEME_ZH_LABELS: Record<ColorSchemeName, string> = {
  amber: '琥珀',
  aurora: '极光',
  sunset: '落日',
  ocean: '深海',
  violet: '紫罗兰',
  rose: '玫瑰',
  cyan: '青碧',
  indigo: '靛蓝',
  lime: '青柠',
  orange: '暖橙',
  fuchsia: '品红',
  slate: '岩灰',
};

export const STORAGE_KEY = 'color-scheme-override';
export const THEME_STORAGE_KEY = 'theme';
export const THEME_MEDIA_QUERY = '(prefers-color-scheme: dark)';
export const DEFAULT_THEME = 'dark';
