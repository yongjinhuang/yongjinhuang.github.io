export { DEFAULT_VAULT, DOCS_STORAGE_KEYS } from './vault-registry';
export { printArticleHtml } from './print-doc';
export {
  nextCodeFenceState,
  stripMarkdownFormatting,
  buildHeadingIdMap,
  findHeadingBySlug,
} from './markdown-utils';
export {
  getCachedDocContent,
  fetchDocContent,
  prefetchDocContent,
  getCachedVaultManifest,
  loadVaultManifest,
} from './content-loader';
export {
  KOKORO_VOICES,
  extractSpeechSegments,
  findBestSpeechSegmentIndex,
  type KokoroVoiceId,
} from './speech-utils';
export { parseFolderGlossary, findFolderGlossaryMeta } from './glossary-utils';
export { getCachedFolderGlossary } from './glossary-loader';
export { registerWarmKokoroSynthesizer } from './kokoro-bridge';
export { stopGlossaryPronunciation } from './pronounce';
export { tokenizeSearchQuery } from './search-utils';
export { highlightMatches } from './highlight-matches';
export { type ScrollProgressStore } from './scroll-progress';
