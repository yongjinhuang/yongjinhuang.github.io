import type { KokoroVoiceId } from './speech-utils';

export type WarmKokoroSynthesizer = (
  text: string,
  voice: KokoroVoiceId
) => Promise<string | null>;

let warmKokoroSynthesizer: WarmKokoroSynthesizer | null = null;

export function registerWarmKokoroSynthesizer(
  fn: WarmKokoroSynthesizer | null
): void {
  warmKokoroSynthesizer = fn;
}

export async function requestWarmKokoroSynthesis(
  text: string,
  voice: KokoroVoiceId
): Promise<string | null> {
  if (!warmKokoroSynthesizer) return null;
  try {
    return await warmKokoroSynthesizer(text, voice);
  } catch {
    return null;
  }
}
