export {
  DEFAULT_VAULT,
  DOCS_STORAGE_KEYS,
  VAULT_META,
  CATEGORY_LABELS,
  formatVaultSlugLabel,
} from './vault-registry';
export { CODE_THEMES, isValidCodeTheme, type CodeThemeId } from './code-themes';
export { LruCache } from './lru-cache';
export {
  useFileSelection,
  type FileSelectionState,
  type NavigateDocOptions,
} from './useFileSelection';
export { escapeHtml, printArticleHtml } from './print-doc';
export {
  ESCAPED_DOLLAR_TOKEN,
  nextCodeFenceState,
  normalizeMarkdownMath,
  stripMarkdownFormatting,
  slugify,
  parseMarkdownHeadings,
  buildHeadingIdMap,
  getTextContent,
  resolveImageSrc,
  computeReadingStats,
  extractHeadings,
  extractSearchablePlainText,
  extractHtmlTitle,
  extractHtmlHeadings,
  extractHtmlPlainText,
  decodeHashSlug,
  findHeadingBySlug,
  resolveRelativeDocLink,
  hydrateVaultManifest,
  type ParsedMarkdownHeading,
  type ResolvedDocLink,
} from './markdown-utils';
export {
  seedDocContent,
  getCachedDocContent,
  fetchDocContent,
  prefetchDocContent,
  seedVaultManifest,
  getCachedVaultManifest,
  loadVaultManifest,
  getCachedVaultSearchShard,
  loadVaultSearchShard,
  loadAllVaultSearchShards,
  getCachedSearchIndex,
  loadSearchIndex,
  warmSearchIndexOnIdle,
} from './content-loader';
export {
  KOKORO_VOICES,
  extractSpeechSegments,
  findBestSpeechSegmentIndex,
  type KokoroVoiceId,
  type SpeechSegment,
} from './speech-utils';
export {
  normalizeGlossarySurface,
  parseFolderGlossary,
  cleanSpeakableTerm,
  buildEntryHighlightRegex,
  compileGlossaryMatcher,
  extractGlossarySearchData,
  findFolderGlossaryMeta,
  type GlossaryMatcher,
} from './glossary-utils';
export {
  createRehypeFolderGlossary,
  type HastNode,
} from './rehype-folder-glossary';
export {
  getCachedFolderGlossary,
  loadFolderGlossary,
  prefetchFolderGlossary,
} from './glossary-loader';
export {
  registerWarmKokoroSynthesizer,
  requestWarmKokoroSynthesis,
  type WarmKokoroSynthesizer,
} from './kokoro-bridge';
export {
  pronounceGlossaryText,
  stopGlossaryPronunciation,
  type GlossaryAccent,
  type PronounceGlossaryOptions,
} from './pronounce';
export {
  escapeRegExp,
  tokenizeSearchQuery,
  highlightMatches,
  type HighlightMatchesOptions,
} from './highlight-matches';
export {
  MAX_SCROLL_PROGRESS_ENTRIES,
  MIN_SCROLLABLE_DELTA_PX,
  TOP_SNAP_THRESHOLD_PX,
  parseScrollProgressMap,
  serializeScrollProgressMap,
  recordDocScrollProgress,
  resolveRestoredScrollTop,
  createScrollProgressStore,
  type DocScrollProgress,
  type DocScrollProgressMap,
  type ScrollProgressStorage,
  type ScrollProgressStore,
  type CreateScrollProgressStoreOptions,
} from './scroll-progress';
export {
  MIN_SIDEBAR_WIDTH,
  DEFAULT_SIDEBAR_WIDTH,
  MAX_SIDEBAR_WIDTH,
  COLLAPSE_THRESHOLD_PX,
  clampSidebarWidth,
  useSidebarResize,
  type UseSidebarResizeOptions,
  type SidebarSeparatorProps,
  type UseSidebarResizeResult,
} from './useSidebarResize';
