export const CODE_THEMES = [
  { id: 'github', label: 'GitHub', type: 'light' },
  { id: 'github-dark', label: 'GitHub Dark', type: 'dark' },
  { id: 'monokai', label: 'Monokai', type: 'dark' },
  { id: 'dracula', label: 'Dracula', type: 'dark' },
  { id: 'one-dark', label: 'One Dark', type: 'dark' },
  { id: 'nord', label: 'Nord', type: 'dark' },
  { id: 'solarized-light', label: 'Solarized Light', type: 'light' },
] as const;

export type CodeThemeId = (typeof CODE_THEMES)[number]['id'];

export function isValidCodeTheme(val: unknown): val is CodeThemeId {
  return (
    typeof val === 'string' && CODE_THEMES.some((theme) => theme.id === val)
  );
}
