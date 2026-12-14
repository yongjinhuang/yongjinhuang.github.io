import type { CefrLevel } from '@/types';

export const CEFR_LEVELS: readonly CefrLevel[];

export function isValidCefrLevel(value: unknown): value is CefrLevel;
export function normalizeGlossarySurface(surface: string): string;
export function cleanSpeakableTerm(term: string): string;
export function escapeRegexToken(token: string): string;
export function collectEntrySurfaces(entry: {
  readonly term?: string;
  readonly forms?: readonly string[];
}): string[];
export function buildGlossaryBoundaryRegex(
  surfaces: Iterable<string>,
  flags?: string
): RegExp | null;
