'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import type { Locale } from '@/app/i18n/settings';
import { AnimatedBackground } from '@/components/layout';
import { Experience, Intro, Skills } from '@/components/sections';
import { usePortfolioView } from '@/components/theme';
import { CollapsibleSection } from '@/components/ui';
import { useIsomorphicLayoutEffect } from '@/lib/use-isomorphic-layout-effect';
import type { Translations } from '@/types';

const CyberStudioView = dynamic(
  () => import('@/components/immersive/CyberStudioView'),
  {
    ssr: false,
    loading: () => (
      <div
        data-immersive-shell=""
        className="fixed inset-0 top-16 z-10 flex items-center justify-center bg-[var(--studio-bg)]"
      >
        <div
          role="status"
          aria-live="polite"
          className="immersive-glass rounded-full px-4 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2.5"
        >
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full border-2 border-accent border-t-transparent animate-spin motion-reduce:animate-none"
          />
          <span>Loading 3D studio…</span>
        </div>
      </div>
    ),
  }
);

export interface PortfolioHomeShellProps {
  readonly t: Translations;
  readonly locale: Locale;
}

export function PortfolioHomeShell({ t, locale }: PortfolioHomeShellProps) {
  const { viewMode } = usePortfolioView();
  const [hydrated, setHydrated] = useState(false);

  useIsomorphicLayoutEffect(() => {
    setHydrated(true);
  }, []);

  // Static SSR HTML & Classic mode both render the full semantic portfolio (<h1>, Experience, Skills).
  // In Immersive mode, pre-hydration CSS (`html[data-portfolio-view='immersive'] [data-classic-shell]`)
  // keeps it invisible before first paint, and once hydrated only CyberStudioView mounts (so Classic
  // mode never fetches Three.js and Immersive mode has zero duplicate DOM IDs).
  if (!hydrated || viewMode === 'classic') {
    return (
      <div data-classic-shell="">
        <AnimatedBackground />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12 md:space-y-16">
          <Intro
            intro={t.intro}
            details={t.details}
            education={t.education}
            locale={locale}
          />

          <Experience experience={t.experience} />

          <CollapsibleSection
            id="skills"
            tagline={t.skills.tagline}
            title={t.skills.title}
          >
            <Skills skills={t.skills} />
          </CollapsibleSection>
        </div>
      </div>
    );
  }

  return <CyberStudioView t={t} locale={locale} />;
}
