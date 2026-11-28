import type { SearchHeadingItem } from '@/types';
import { buildHeadingIdMap, stripMarkdownFormatting } from './markdown-utils';

export const KOKORO_VOICES = [
  { id: 'af_heart', label: 'Heart (US · Warm)', lang: 'en-US' },
  { id: 'af_bella', label: 'Bella (US · Clear)', lang: 'en-US' },
  { id: 'af_nova', label: 'Nova (US · Natural)', lang: 'en-US' },
  { id: 'am_michael', label: 'Michael (US · Narrator)', lang: 'en-US' },
  { id: 'am_fenrir', label: 'Fenrir (US · Deep)', lang: 'en-US' },
  { id: 'bf_emma', label: 'Emma (UK · Crisp)', lang: 'en-GB' },
  { id: 'bm_george', label: 'George (UK · Classic)', lang: 'en-GB' },
  { id: 'bm_fable', label: 'Fable (UK · Story)', lang: 'en-GB' },
] as const;

export type KokoroVoiceId = (typeof KOKORO_VOICES)[number]['id'];

export interface SpeechSegment {
  readonly index: number;
  readonly text: string;
  readonly sectionTitle: string;
  readonly sectionSlug: string;
  readonly isCjk: boolean;
}

const MAX_CHUNK_CHARS = 230;

function hasSignificantCjk(text: string): boolean {
  const cjk = text.match(/[一-鿿㐀-䶿]/g);
  if (!cjk || cjk.length === 0) return false;
  return cjk.length >= 3 || cjk.length / Math.max(1, text.length) > 0.1;
}

function cleanLineForSpeech(raw: string): string {
  const withoutLatex = raw
    .replace(
      /^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|INFO|EXAMPLE|SUMMARY)\][+-]?\s*/i,
      '$1: '
    )
    .replace(/\\rightarrow\b|\\to\b/g, ' to ')
    .replace(/\\approx\b/g, ' approximately ')
    .replace(/\\times\b/g, ' times ')
    .replace(/\\le\b|\\leq\b/g, ' at most ')
    .replace(/\\ge\b|\\geq\b/g, ' at least ');

  return stripMarkdownFormatting(withoutLatex)
    .replace(/^>\s*/, '')
    .replace(/^[-*+]\s+\[[ xX]\]\s+/, '')
    .replace(/^[-*+]\s+/, '')
    .replace(/^\d+\.\s+/, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[─│┌┐└┘├┤┬┴┼═║╔╗╚╝╠╣╦╩╬▲▼◄►\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitIntoChunks(paragraph: string): string[] {
  if (paragraph.length <= MAX_CHUNK_CHARS) {
    return [paragraph];
  }

  const parts = paragraph
    .split(/(?<=[.!?。！？；;])\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  for (const sentence of parts) {
    if (sentence.length > MAX_CHUNK_CHARS) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      const subParts = sentence
        .split(/(?<=[,，:：—])\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      let subBuf = '';
      for (const sp of subParts) {
        if (subBuf && subBuf.length + 1 + sp.length > MAX_CHUNK_CHARS) {
          chunks.push(subBuf);
          subBuf = sp;
        } else {
          subBuf = subBuf ? `${subBuf} ${sp}` : sp;
        }
      }
      if (subBuf) chunks.push(subBuf);
      continue;
    }

    if (current && current.length + 1 + sentence.length > MAX_CHUNK_CHARS) {
      chunks.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

export function extractSpeechSegments(
  markdown: string
): readonly SpeechSegment[] {
  if (!markdown) return [];

  const lines = markdown.split('\n');
  const headingIdMap = buildHeadingIdMap(markdown);
  const rawBlocks: Array<{
    text: string;
    sectionTitle: string;
    sectionSlug: string;
  }> = [];

  let inCodeBlock = false;
  let inMathBlock = false;
  let currentSectionTitle = '';
  let currentSectionSlug = '';
  let paragraphBuf: string[] = [];

  const flushParagraph = () => {
    if (paragraphBuf.length === 0) return;
    const joined = paragraphBuf.join(' ').replace(/\s+/g, ' ').trim();
    paragraphBuf = [];
    if (joined.length >= 2) {
      rawBlocks.push({
        text: joined,
        sectionTitle: currentSectionTitle,
        sectionSlug: currentSectionSlug,
      });
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      flushParagraph();
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    if (trimmed.startsWith('$$')) {
      flushParagraph();
      if (!trimmed.endsWith('$$') || trimmed === '$$') {
        inMathBlock = !inMathBlock;
      }
      continue;
    }
    if (inMathBlock) continue;

    if (!trimmed || /^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      flushParagraph();
      continue;
    }

    // Skip Markdown table rows with separator bars or noisy cells
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      flushParagraph();
      if (/^\|[\s:-]+\|/.test(trimmed)) continue;
      const cells = trimmed
        .slice(1, -1)
        .split('|')
        .map((c) => cleanLineForSpeech(c))
        .filter(Boolean);
      if (cells.length > 0 && cells.length <= 5) {
        const rowSpeech = cells.join(' — ');
        if (rowSpeech.length >= 3) {
          rawBlocks.push({
            text: rowSpeech,
            sectionTitle: currentSectionTitle,
            sectionSlug: currentSectionSlug,
          });
        }
      }
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(rawLine);
    if (headingMatch) {
      flushParagraph();
      const headingInfo: SearchHeadingItem = {
        level: headingMatch[1].length,
        text: cleanLineForSpeech(headingMatch[2]),
        slug: headingIdMap.get(i + 1) ?? '',
      };
      if (headingInfo.text) {
        currentSectionTitle = headingInfo.text;
        currentSectionSlug = headingInfo.slug;
        rawBlocks.push({
          text: `${headingInfo.text}.`,
          sectionTitle: currentSectionTitle,
          sectionSlug: currentSectionSlug,
        });
      }
      continue;
    }

    // List items become standalone spoken units so bullet points have natural cadence
    if (/^(\s*[-*+]|\s*\d+\.)\s+/.test(rawLine)) {
      flushParagraph();
      const cleanedItem = cleanLineForSpeech(trimmed);
      if (cleanedItem.length >= 2) {
        rawBlocks.push({
          text: cleanedItem,
          sectionTitle: currentSectionTitle,
          sectionSlug: currentSectionSlug,
        });
      }
      continue;
    }

    const cleaned = cleanLineForSpeech(trimmed);
    if (cleaned) {
      paragraphBuf.push(cleaned);
    }
  }

  flushParagraph();

  const segments: SpeechSegment[] = [];
  for (const block of rawBlocks) {
    const chunks = splitIntoChunks(block.text);
    for (const chunk of chunks) {
      segments.push({
        index: segments.length,
        text: chunk,
        sectionTitle: block.sectionTitle,
        sectionSlug: block.sectionSlug,
        isCjk: hasSignificantCjk(chunk),
      });
    }
  }

  return segments;
}
