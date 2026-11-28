export {
  useFileSelection,
  type FileSelectionState,
  type NavigateDocOptions,
} from './useFileSelection';
export { escapeHtml, printArticleHtml } from './print-doc';
export {
  ESCAPED_DOLLAR_TOKEN,
  normalizeMarkdownMath,
  stripMarkdownFormatting,
  slugify,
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
  type ResolvedDocLink,
} from './markdown-utils';
export {
  seedDocContent,
  getCachedDocContent,
  fetchDocContent,
  prefetchDocContent,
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
