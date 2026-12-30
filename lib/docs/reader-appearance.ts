export type ReaderFontFamily = 'sans' | 'serif' | 'mono';
export type ReaderFontSize = 'sm' | 'md' | 'lg' | 'xl';
export type ReaderLineWidth = 'narrow' | 'optimal' | 'wide' | 'full';
export type ReaderPaperTheme = 'auto' | 'sepia' | 'dusk' | 'oled';

export interface ReaderAppearancePrefs {
  readonly fontFamily: ReaderFontFamily;
  readonly fontSize: ReaderFontSize;
  readonly lineWidth: ReaderLineWidth;
  readonly paperTheme: ReaderPaperTheme;
  readonly codeLineNumbers: boolean;
  readonly glossaryHighlights: boolean;
}

export const DEFAULT_READER_APPEARANCE: ReaderAppearancePrefs = {
  fontFamily: 'sans',
  fontSize: 'md',
  lineWidth: 'optimal',
  paperTheme: 'auto',
  codeLineNumbers: false,
  glossaryHighlights: true,
};

export const FONT_SIZE_ORDER: readonly ReaderFontSize[] = [
  'sm',
  'md',
  'lg',
  'xl',
];

export const FONT_SIZE_META: Record<
  ReaderFontSize,
  {
    readonly label: string;
    readonly shortLabel: 'S' | 'M' | 'L' | 'XL';
    readonly px: string;
    readonly leading: string;
  }
> = {
  sm: { label: 'Small', shortLabel: 'S', px: '14.5px', leading: '1.68' },
  md: { label: 'Default', shortLabel: 'M', px: '16px', leading: '1.75' },
  lg: { label: 'Large', shortLabel: 'L', px: '17.5px', leading: '1.78' },
  xl: { label: 'Extra Large', shortLabel: 'XL', px: '19px', leading: '1.82' },
};

export const LINE_WIDTH_META: Record<
  ReaderLineWidth,
  {
    readonly label: string;
    readonly proseMax: string;
    readonly blockMax: string;
    readonly displayHint: string;
  }
> = {
  narrow: {
    label: 'Focus',
    proseMax: '31rem',
    blockMax: '44rem',
    displayHint: '~60ch',
  },
  optimal: {
    label: 'Optimal',
    proseMax: '35rem',
    blockMax: '50rem',
    displayHint: '~70ch',
  },
  wide: {
    label: 'Wide',
    proseMax: '42rem',
    blockMax: '62rem',
    displayHint: '~84ch',
  },
  full: {
    label: 'Full',
    proseMax: '100%',
    blockMax: '100%',
    displayHint: '100%',
  },
};

export const FONT_OPTIONS: ReadonlyArray<{
  readonly id: ReaderFontFamily;
  readonly label: string;
  readonly sampleClass: string;
  readonly hint: string;
}> = [
  {
    id: 'sans',
    label: 'Sans',
    sampleClass: 'font-sans',
    hint: 'Plus Jakarta',
  },
  {
    id: 'serif',
    label: 'Serif',
    sampleClass: 'font-serif',
    hint: 'Newsreader',
  },
  {
    id: 'mono',
    label: 'Mono',
    sampleClass: 'font-mono',
    hint: 'JetBrains',
  },
];

export const PAPER_OPTIONS: ReadonlyArray<{
  readonly id: ReaderPaperTheme;
  readonly label: string;
  readonly swatchClass: string;
}> = [
  {
    id: 'auto',
    label: 'Studio',
    swatchClass:
      'bg-white dark:bg-[#11131a] border-gray-300 dark:border-white/25',
  },
  {
    id: 'sepia',
    label: 'Sepia',
    swatchClass:
      'bg-[#fbf6ec] dark:bg-[#1c1814] border-[#d6c7ae] dark:border-[#4a3e31]',
  },
  {
    id: 'dusk',
    label: 'Dusk',
    swatchClass:
      'bg-[#eff4f9] dark:bg-[#1d2430] border-[#b8c7d9] dark:border-[#3b4961]',
  },
  {
    id: 'oled',
    label: 'OLED',
    swatchClass:
      'bg-white dark:bg-[#050507] border-gray-400 dark:border-white/35',
  },
];

export function isValidReaderFontFamily(v: unknown): v is ReaderFontFamily {
  return v === 'sans' || v === 'serif' || v === 'mono';
}

export function isValidReaderFontSize(v: unknown): v is ReaderFontSize {
  return v === 'sm' || v === 'md' || v === 'lg' || v === 'xl';
}

export function isValidReaderLineWidth(v: unknown): v is ReaderLineWidth {
  return v === 'narrow' || v === 'optimal' || v === 'wide' || v === 'full';
}

export function isValidReaderPaperTheme(v: unknown): v is ReaderPaperTheme {
  return v === 'auto' || v === 'sepia' || v === 'dusk' || v === 'oled';
}
