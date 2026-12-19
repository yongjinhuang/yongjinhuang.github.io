'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  pronounceGlossaryText,
  stopGlossaryPronunciation,
  type GlossaryAccent,
} from '../pronounce';

export function useGlossaryPronunciation<T extends string = string>() {
  const [speakingKey, setSpeakingKey] = useState<T | null>(null);
  const speakingRef = useRef<T | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (speakingRef.current !== null) {
        speakingRef.current = null;
        stopGlossaryPronunciation();
      }
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (speakingRef.current !== null) {
      speakingRef.current = null;
      stopGlossaryPronunciation();
    }
    setSpeakingKey(null);
  }, []);

  const toggleSpeak = useCallback(
    (key: T, text: string, accent: GlossaryAccent, isHeadword = true) => {
      if (speakingRef.current === key) {
        speakingRef.current = null;
        stopGlossaryPronunciation();
        setSpeakingKey(null);
        return;
      }

      speakingRef.current = key;
      setSpeakingKey(key);

      void pronounceGlossaryText(text, accent, {
        isHeadword,
        onEnd: () => {
          if (speakingRef.current === key) {
            speakingRef.current = null;
          }
          if (!mountedRef.current) return;
          setSpeakingKey((curr) => (curr === key ? null : curr));
        },
      });
    },
    []
  );

  return { speakingKey, toggleSpeak, stopSpeaking } as const;
}
