import {
  extractHtmlPlainText,
  nextCodeFenceState,
  parseMarkdownHeadings,
  stripMarkdownFormatting,
} from './markdown-utils.ts';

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
  readonly kokoroText: string;
  readonly sectionTitle: string;
  readonly sectionSlug: string;
  readonly startLine: number;
  readonly isCjk: boolean;
}

const MAX_CHUNK_CHARS = 230;

/**
 * Only classify a segment as Chinese (`System ZH`) when CJK ideographs genuinely
 * outweigh Latin prose. English sentences containing parenthetical Chinese glosses
 * (e.g. "Green Tea (绿茶)" or "Post-Fermentation (渥堆后发酵)") stay on Kokoro-82M EN.
 */
function isPredominantlyCjk(text: string): boolean {
  const cjkMatches = text.match(/[㐀-䶿一-鿿]/g);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  if (cjkCount === 0) return false;

  const latinMatches = text.match(/[A-Za-z]/g);
  const latinChars = latinMatches ? latinMatches.length : 0;
  if (latinChars === 0) return true;

  return cjkCount * 2.0 > latinChars;
}

/**
 * Cleans an English-dominant chunk for Kokoro-82M English phoneme synthesis
 * by stripping inline parenthetical CJK glosses while preserving any English
 * words inside mixed parentheses.
 */
function buildKokoroEnglishText(text: string): string {
  const cleaned = text
    // Remove parentheses/brackets that contain only CJK + punctuation/digits
    .replace(
      /[（(][\s㐀-䶿一-鿿　-〿＀-￯0-9/|+&=,:;.~–—-]*[㐀-䶿一-鿿][\s㐀-䶿一-鿿　-〿＀-￯0-9/|+&=,:;.~–—-]*[)）]/g,
      ' '
    )
    // Strip remaining inline CJK characters and CJK-specific punctuation
    .replace(/[㐀-䶿一-鿿　-〿＀-￯]+/g, ' ')
    // Clean orphaned leading/trailing connectors left inside mixed parentheses, e.g. "( + = Umami)" -> "(Umami)"
    .replace(/\(\s*[,:;+/=–—-]+\s*/g, '(')
    .replace(/\s*[,:;+/=–—-]+\s*\)/g, ')')
    .replace(/\(\s*\)/g, ' ')
    .replace(/->|→/g, ' to ')
    .replace(/°C\b/g, ' degrees Celsius')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.length >= 2 ? cleaned : text;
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

function splitOversizedClause(clause: string, maxChars: number): string[] {
  if (clause.length <= maxChars) return [clause];
  const words = clause.split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    const hardChunks: string[] = [];
    for (let i = 0; i < clause.length; i += maxChars) {
      hardChunks.push(clause.slice(i, i + maxChars));
    }
    return hardChunks;
  }

  const out: string[] = [];
  let buf = '';
  for (const word of words) {
    if (word.length > maxChars) {
      if (buf) {
        out.push(buf);
        buf = '';
      }
      for (let i = 0; i < word.length; i += maxChars) {
        out.push(word.slice(i, i + maxChars));
      }
      continue;
    }
    if (buf && buf.length + 1 + word.length > maxChars) {
      out.push(buf);
      buf = word;
    } else {
      buf = buf ? `${buf} ${word}` : word;
    }
  }
  if (buf) out.push(buf);
  return out;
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
        if (sp.length > MAX_CHUNK_CHARS) {
          if (subBuf) {
            chunks.push(subBuf);
            subBuf = '';
          }
          chunks.push(...splitOversizedClause(sp, MAX_CHUNK_CHARS));
        } else if (subBuf && subBuf.length + 1 + sp.length > MAX_CHUNK_CHARS) {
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

  if (/^\s*<!doctype\s+html/i.test(markdown) || /<html[\s>]/i.test(markdown)) {
    const plain = extractHtmlPlainText(markdown);
    const chunks = splitIntoChunks(plain);
    return chunks.map((chunk, idx) => {
      const cjkDominant = isPredominantlyCjk(chunk);
      return {
        index: idx,
        text: chunk,
        kokoroText: cjkDominant ? chunk : buildKokoroEnglishText(chunk),
        sectionTitle: '',
        sectionSlug: '',
        startLine: 1,
        isCjk: cjkDominant,
      };
    });
  }

  let lineOffset = 0;
  let bodyMarkdown = markdown;
  const frontmatterMatch = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(
    markdown
  );
  if (frontmatterMatch) {
    const matched = frontmatterMatch[0];
    lineOffset = matched.split('\n').length - (matched.endsWith('\n') ? 1 : 0);
    bodyMarkdown = markdown.slice(matched.length);
  }

  const headingSlugByLine = new Map<number, string>();
  for (const heading of parseMarkdownHeadings(bodyMarkdown)) {
    headingSlugByLine.set(heading.line + lineOffset, heading.slug);
  }

  const lines = bodyMarkdown.split('\n');
  const rawBlocks: Array<{
    text: string;
    sectionTitle: string;
    sectionSlug: string;
    startLine: number;
  }> = [];

  let openFence: string | null = null;
  let inMathBlock = false;
  let currentSectionTitle = '';
  let currentSectionSlug = '';
  let paragraphBuf: string[] = [];
  let paragraphStartLine = 1 + lineOffset;

  const flushParagraph = () => {
    if (paragraphBuf.length === 0) return;
    const joined = paragraphBuf.join(' ').replace(/\s+/g, ' ').trim();
    const blockStartLine = paragraphStartLine;
    paragraphBuf = [];
    if (joined.length >= 2) {
      rawBlocks.push({
        text: joined,
        sectionTitle: currentSectionTitle,
        sectionSlug: currentSectionSlug,
        startLine: blockStartLine,
      });
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1 + lineOffset;
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    const nextFence = nextCodeFenceState(openFence, rawLine);
    if (nextFence !== openFence || openFence !== null) {
      flushParagraph();
      openFence = nextFence;
      continue;
    }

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
            startLine: lineNum,
          });
        }
      }
      continue;
    }

    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(rawLine);
    if (headingMatch) {
      flushParagraph();
      const headingText = cleanLineForSpeech(headingMatch[2]);
      const headingSlug = headingSlugByLine.get(lineNum) ?? '';
      if (headingText) {
        currentSectionTitle = headingText;
        currentSectionSlug = headingSlug;
        rawBlocks.push({
          text: `${headingText}.`,
          sectionTitle: currentSectionTitle,
          sectionSlug: currentSectionSlug,
          startLine: lineNum,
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
          startLine: lineNum,
        });
      }
      continue;
    }

    const cleaned = cleanLineForSpeech(trimmed);
    if (cleaned) {
      if (paragraphBuf.length === 0) {
        paragraphStartLine = lineNum;
      }
      paragraphBuf.push(cleaned);
    }
  }

  flushParagraph();

  const segments: SpeechSegment[] = [];
  for (const block of rawBlocks) {
    const chunks = splitIntoChunks(block.text);
    for (const chunk of chunks) {
      const cjkDominant = isPredominantlyCjk(chunk);
      segments.push({
        index: segments.length,
        text: chunk,
        kokoroText: cjkDominant ? chunk : buildKokoroEnglishText(chunk),
        sectionTitle: block.sectionTitle,
        sectionSlug: block.sectionSlug,
        startLine: block.startLine,
        isCjk: cjkDominant,
      });
    }
  }

  return segments;
}

export function findBestSpeechSegmentIndex(
  segments: readonly SpeechSegment[],
  query: { readonly startLine?: number | null; readonly text?: string }
): number {
  if (segments.length === 0) return 0;

  const cleanedRaw = cleanLineForSpeech(query.text ?? '')
    .toLowerCase()
    .trim();
  const firstSentence = cleanedRaw
    .split(/[.!?。！？；;\n]/)[0]
    ?.trim()
    .slice(0, 72);
  const probes = [cleanedRaw.slice(0, 72), firstSentence].filter(
    (p): p is string => Boolean(p && p.length >= 3)
  );

  const lowerSegments = segments.map((s) => s.text.toLowerCase());
  const hasTargetLine =
    typeof query.startLine === 'number' && query.startLine > 0;
  const targetLine = hasTargetLine ? (query.startLine as number) : 0;

  for (const probe of probes) {
    if (hasTargetLine) {
      for (let i = 0; i < segments.length; i++) {
        if (
          Math.abs(segments[i].startLine - targetLine) <= 15 &&
          lowerSegments[i].includes(probe)
        ) {
          return segments[i].index;
        }
      }
    }

    for (let i = 0; i < segments.length; i++) {
      if (lowerSegments[i].includes(probe)) {
        return segments[i].index;
      }
    }
  }

  const firstWords = cleanedRaw.split(/\s+/).slice(0, 4).join(' ');
  if (firstWords.length >= 4) {
    if (hasTargetLine) {
      for (let i = 0; i < segments.length; i++) {
        if (
          Math.abs(segments[i].startLine - targetLine) <= 15 &&
          lowerSegments[i].includes(firstWords)
        ) {
          return segments[i].index;
        }
      }
    }
    for (let i = 0; i < segments.length; i++) {
      if (lowerSegments[i].includes(firstWords)) {
        return segments[i].index;
      }
    }
  }

  if (hasTargetLine) {
    const atOrAfter = segments.find((s) => s.startLine >= targetLine);
    if (atOrAfter) return atOrAfter.index;
    return segments[segments.length - 1].index;
  }

  return 0;
}
