import type { CefrLevel } from '@/types';

export const CEFR_LEVELS: readonly CefrLevel[];

export function isValidCefrLevel(value: unknown): value is CefrLevel;
export function normalizeGlossarySurface(surface: string): string;
export function cleanSpeakableTerm(term: string): string;
export function collectEntrySurfaces(entry: {
  readonly term?: string;
  readonly forms?: readonly string[];
}): string[];
export interface GlossaryBoundaryRegexOptions {
  readonly flags?: string;
  readonly capture?: boolean;
}

export function buildGlossaryBoundaryRegex(
  surfaces: Iterable<string>,
  options?: string | GlossaryBoundaryRegexOptions
): RegExp | null;
