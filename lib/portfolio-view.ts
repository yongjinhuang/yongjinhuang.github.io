export const PORTFOLIO_VIEW_MODES = ['immersive', 'classic'] as const;

export type PortfolioViewMode = (typeof PORTFOLIO_VIEW_MODES)[number];

export const DEFAULT_PORTFOLIO_VIEW: PortfolioViewMode = 'immersive';
export const PORTFOLIO_VIEW_STORAGE_KEY = 'portfolio-view-mode';
export const PORTFOLIO_VIEW_QUERY_PARAM = 'view';

export function isPortfolioViewMode(
  value: unknown
): value is PortfolioViewMode {
  return (
    typeof value === 'string' &&
    (PORTFOLIO_VIEW_MODES as readonly string[]).includes(value)
  );
}

/**
 * Extracts `?view=immersive` or `?view=classic` from a URL query string.
 */
export function parseViewModeFromSearch(
  search: string
): PortfolioViewMode | null {
  if (!search) return null;
  const normalized = search.startsWith('?') ? search.slice(1) : search;
  if (!normalized) return null;

  const params = new URLSearchParams(normalized);
  const raw = params.get(PORTFOLIO_VIEW_QUERY_PARAM)?.trim().toLowerCase();
  return isPortfolioViewMode(raw) ? raw : null;
}

export interface ResolvePortfolioViewOptions {
  readonly search?: string;
  readonly storedValue?: string | null;
  readonly webglSupported?: boolean;
}

/**
 * Resolves the active portfolio view mode with deterministic priority:
 *   1. Fallback to `'classic'` if WebGL is explicitly unsupported
 *   2. URL query override (`?view=classic` | `?view=immersive`)
 *   3. Persisted `localStorage` preference
 *   4. Default (`'immersive'`)
 */
export function resolveInitialPortfolioView({
  search = '',
  storedValue = null,
  webglSupported = true,
}: ResolvePortfolioViewOptions = {}): PortfolioViewMode {
  if (!webglSupported) {
    return 'classic';
  }

  const queryMode = parseViewModeFromSearch(search);
  if (queryMode) {
    return queryMode;
  }

  if (isPortfolioViewMode(storedValue)) {
    return storedValue;
  }

  return DEFAULT_PORTFOLIO_VIEW;
}

let cachedWebGLSupport: boolean | null = null;

/**
 * Probes WebGL2 / WebGL availability once per browser session and releases
 * the temporary context immediately so no GPU context slot is held.
 */
export function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return true;
  }
  if (cachedWebGLSupport !== null) {
    return cachedWebGLSupport;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    cachedWebGLSupport = Boolean(gl);
    if (gl && 'getExtension' in gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    cachedWebGLSupport = false;
  }

  return cachedWebGLSupport;
}

/**
 * Builds the synchronous pre-paint inline bootstrap script injected in
 * `app/[lang]/layout.tsx` to set `data-portfolio-view` on `<html>` before first paint.
 */
export function buildPortfolioViewBootstrapScript(): string {
  return `(function(){try{var r=document.documentElement;var q=new URLSearchParams(window.location.search).get(${JSON.stringify(PORTFOLIO_VIEW_QUERY_PARAM)});var v=q&&q.trim().toLowerCase();if(v!=='immersive'&&v!=='classic'){var s=localStorage.getItem(${JSON.stringify(PORTFOLIO_VIEW_STORAGE_KEY)});v=(s==='immersive'||s==='classic')?s:${JSON.stringify(DEFAULT_PORTFOLIO_VIEW)};}r.setAttribute('data-portfolio-view',v);}catch(e){document.documentElement.setAttribute('data-portfolio-view',${JSON.stringify(DEFAULT_PORTFOLIO_VIEW)});}})();`;
}
