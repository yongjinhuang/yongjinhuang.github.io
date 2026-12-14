'use client';

import { cleanSpeakableTerm } from './glossary-utils';
import { requestWarmKokoroSynthesis } from './kokoro-bridge';
import type { KokoroVoiceId } from './speech-utils';

export type GlossaryAccent = 'uk' | 'us';

export interface PronounceGlossaryOptions {
  readonly isHeadword?: boolean;
  readonly rate?: number;
  readonly onEnd?: () => void;
}

const UK_PREFERRED_VOICES = [
  'Daniel',
  'Martha',
  'Arthur',
  'Google UK English Female',
  'Google UK English Male',
] as const;

const US_PREFERRED_VOICES = [
  'Samantha',
  'Ava',
  'Alex',
  'Google US English',
] as const;

let glossaryAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeOnEnd: (() => void) | null = null;
let pronounceToken = 0;
let cachedBrowserVoices: SpeechSynthesisVoice[] = [];
let browserVoicesSubscribed = false;

function getOrCreateGlossaryAudio(): HTMLAudioElement {
  if (!glossaryAudio) {
    glossaryAudio = new Audio();
    glossaryAudio.preload = 'auto';
  }
  return glossaryAudio;
}

function getCachedBrowserVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }

  if (!browserVoicesSubscribed) {
    browserVoicesSubscribed = true;
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        try {
          cachedBrowserVoices = window.speechSynthesis.getVoices();
        } catch {
          cachedBrowserVoices = [];
        }
      });
    } catch {
      // Ignore environments where voiceschanged is unsupported
    }
  }

  if (cachedBrowserVoices.length === 0) {
    try {
      cachedBrowserVoices = window.speechSynthesis.getVoices();
    } catch {
      return [];
    }
  }

  return cachedBrowserVoices;
}

function selectBestBrowserVoice(
  accent: GlossaryAccent
): SpeechSynthesisVoice | null {
  const voices = getCachedBrowserVoices();
  if (!Array.isArray(voices) || voices.length === 0) {
    return null;
  }

  const targetLang = accent === 'uk' ? 'en-GB' : 'en-US';
  const targetPrefix = targetLang.toLowerCase();
  const preferredNames =
    accent === 'uk' ? UK_PREFERRED_VOICES : US_PREFERRED_VOICES;

  const langMatched = voices.filter(
    (v) =>
      v.lang.startsWith(targetLang) ||
      v.lang.replace(/_/g, '-').toLowerCase().startsWith(targetPrefix)
  );

  for (const name of preferredNames) {
    const nameLower = name.toLowerCase();
    const exactOrContains = langMatched.find(
      (v) =>
        v.name === name ||
        v.name.toLowerCase() === nameLower ||
        v.name.toLowerCase().includes(nameLower)
    );
    if (exactOrContains) return exactOrContains;
  }

  if (langMatched.length > 0) {
    return langMatched.find((v) => v.localService) ?? langMatched[0];
  }

  for (const name of preferredNames) {
    const nameLower = name.toLowerCase();
    const fallbackMatch = voices.find(
      (v) =>
        v.name === name ||
        v.name.toLowerCase() === nameLower ||
        v.name.toLowerCase().includes(nameLower)
    );
    if (fallbackMatch) return fallbackMatch;
  }

  return null;
}

export function stopGlossaryPronunciation(): void {
  pronounceToken += 1;

  if (glossaryAudio) {
    glossaryAudio.onended = null;
    glossaryAudio.onerror = null;
    try {
      glossaryAudio.pause();
      glossaryAudio.currentTime = 0;
      glossaryAudio.removeAttribute('src');
    } catch {
      // Ignore audio reset errors
    }
  }

  if (activeUtterance) {
    activeUtterance.onend = null;
    activeUtterance.onerror = null;
    activeUtterance = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation errors
      }
    }
  }

  if (activeOnEnd) {
    const prevCallback = activeOnEnd;
    activeOnEnd = null;
    prevCallback();
  }
}

function speakWithBrowserSynthesis(
  text: string,
  accent: GlossaryAccent,
  rate: number | undefined,
  token: number,
  finishIfCurrent: () => void
): void {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    finishIfCurrent();
    return;
  }

  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = accent === 'uk' ? 'en-GB' : 'en-US';
    const selectedVoice = selectBestBrowserVoice(accent);

    utterance.lang = targetLang;
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.rate = rate ?? 0.92;

    activeUtterance = utterance;

    utterance.onend = () => {
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      if (pronounceToken !== token) return;
      finishIfCurrent();
    };

    utterance.onerror = () => {
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      if (pronounceToken !== token) return;
      finishIfCurrent();
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    if (activeUtterance) {
      activeUtterance = null;
    }
    finishIfCurrent();
  }
}

export async function pronounceGlossaryText(
  text: string,
  accent: GlossaryAccent,
  opts?: PronounceGlossaryOptions
): Promise<void> {
  stopGlossaryPronunciation();

  const speakableText = (
    opts?.isHeadword ? cleanSpeakableTerm(text) : text.trim()
  )
    .replace(/\s+/g, ' ')
    .trim();

  if (!speakableText || typeof window === 'undefined') {
    opts?.onEnd?.();
    return;
  }

  const myToken = ++pronounceToken;
  activeOnEnd = opts?.onEnd ?? null;

  const finishIfCurrent = () => {
    if (pronounceToken !== myToken) return;
    const cb = activeOnEnd;
    activeOnEnd = null;
    cb?.();
  };

  if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
    try {
      (
        navigator as Navigator & { audioSession: { type: string } }
      ).audioSession.type = 'playback';
    } catch {
      // Ignore unsupported environments
    }
  }

  const kokoroVoice: KokoroVoiceId = accent === 'uk' ? 'bf_emma' : 'af_heart';
  const wavUrl = await requestWarmKokoroSynthesis(speakableText, kokoroVoice);

  if (pronounceToken !== myToken) {
    return;
  }

  if (wavUrl) {
    try {
      const audio = getOrCreateGlossaryAudio();
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.src = wavUrl;
      audio.playbackRate = opts?.rate ?? 1;

      audio.onended = () => {
        if (pronounceToken !== myToken) return;
        finishIfCurrent();
      };

      audio.onerror = () => {
        if (pronounceToken !== myToken) return;
        speakWithBrowserSynthesis(
          speakableText,
          accent,
          opts?.rate,
          myToken,
          finishIfCurrent
        );
      };

      await audio.play();
      if (pronounceToken !== myToken) {
        audio.pause();
      }
      return;
    } catch {
      if (pronounceToken !== myToken) {
        return;
      }
      // Fall back to Web Speech API below
    }
  }

  speakWithBrowserSynthesis(
    speakableText,
    accent,
    opts?.rate,
    myToken,
    finishIfCurrent
  );
}
