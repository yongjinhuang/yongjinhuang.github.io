'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Image from 'next/image';
import {
  FiArrowLeft,
  FiCode,
  FiDisc,
  FiExternalLink,
  FiLayers,
  FiPause,
  FiPlay,
  FiTool,
} from 'react-icons/fi';
import { InlineMarkdown } from '@/components/sections/Experience';
import { SkillTag } from '@/components/ui';
import { getSkillIcon } from '@/lib/skills';
import { LOFI_RADIO_STATIONS } from '@/lib/three/lofi-beat-synth';
import type { StudioStationId } from '@/lib/three/studio-camera-presets';
import { cn, isCurrentExperience, splitTechStack } from '@/lib/utils';
import type { Translations } from '@/types';

export interface StudioStationDrawerProps {
  readonly station: Exclude<StudioStationId, 'overview'>;
  readonly t: Translations;
  readonly beatPlaying: boolean;
  readonly radioStationIdx: number;
  readonly onToggleBeat: () => void;
  readonly onSelectRadioStation: (idx: number) => void;
  readonly onClose: () => void;
}

export function StudioStationDrawer({
  station,
  t,
  beatPlaying,
  radioStationIdx,
  onToggleBeat,
  onSelectRadioStation,
  onClose,
}: StudioStationDrawerProps) {
  const [selectedCompanyIdx, setSelectedCompanyIdx] = useState(0);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    backButtonRef.current?.focus();
  }, [station]);

  const companies = Object.entries(t.experience.company).map(([id, data]) => ({
    id,
    data,
    isCurrent: isCurrentExperience(data.period),
  }));

  const activeCompany = companies[selectedCompanyIdx] ?? companies[0];

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (companies.length === 0) return;
    let nextIdx = selectedCompanyIdx;
    if (e.key === 'ArrowRight') {
      nextIdx = (selectedCompanyIdx + 1) % companies.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (selectedCompanyIdx - 1 + companies.length) % companies.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = companies.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    setSelectedCompanyIdx(nextIdx);
    tabRefs.current[nextIdx]?.focus();
  };

  return (
    <aside
      aria-label={t.immersive.stations[station]}
      className="fixed inset-x-3 bottom-20 top-20 sm:inset-x-auto sm:right-5 sm:top-20 sm:bottom-24 sm:w-[460px] md:w-[510px] z-30 flex flex-col immersive-glass rounded-2xl overflow-hidden shadow-2xl"
    >
      {/* Top Console Header */}
      <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-gray-300/70 dark:border-white/12 shrink-0 bg-background/40">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-accent shrink-0"
          />
          <h2 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white truncate">
            {t.immersive.stations[station]}
          </h2>
        </div>

        <button
          ref={backButtonRef}
          type="button"
          onClick={onClose}
          className="min-h-9 px-3 py-1.5 rounded-lg border border-[var(--card-border)] bg-[var(--bg-card)] text-xs font-semibold text-gray-700 dark:text-gray-200 inline-flex items-center gap-1.5 [@media(hover:hover)]:hover:border-accent/50 [@media(hover:hover)]:hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors shrink-0"
        >
          <FiArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
          <span>{t.immersive.backToRoom}</span>
        </button>
      </div>

      {/* Scrollable Station Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-5 scrollbar-thin">
        {/* 1. WORKSTATION: Interactive 5-Company Experience Terminal */}
        {station === 'workstation' && activeCompany && (
          <>
            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label={t.experience.title}
              onKeyDown={handleTabKeyDown}
            >
              {companies.map(({ id, data }, idx) => {
                const selected = idx === selectedCompanyIdx;
                return (
                  <button
                    key={id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    id={`workstation-tab-${id}`}
                    type="button"
                    role="tab"
                    tabIndex={selected ? 0 : -1}
                    aria-selected={selected}
                    aria-controls="workstation-company-panel"
                    onClick={() => setSelectedCompanyIdx(idx)}
                    className={cn(
                      'min-h-9 px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                      selected
                        ? 'bg-accent text-accent-foreground border-accent'
                        : 'bg-[var(--bg-card)]/80 border-[var(--card-border)] text-gray-700 dark:text-gray-200 [@media(hover:hover)]:hover:border-accent/50'
                    )}
                  >
                    <span className="truncate max-w-[120px]">
                      {data.name.split(/[（(]/)[0]?.trim()}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              id="workstation-company-panel"
              role="tabpanel"
              aria-labelledby={`workstation-tab-${activeCompany.id}`}
              className="rounded-xl border border-gray-300/70 dark:border-white/10 bg-[var(--bg-card)]/75 p-4 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <time className="text-xs font-mono font-semibold text-accent-text tabular-nums">
                  {activeCompany.data.period}
                </time>
                {activeCompany.isCurrent && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold bg-accent/12 text-accent-text border border-accent/30 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                    {t.experience.currentBadge}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl border border-gray-200 dark:border-white/15 overflow-hidden shrink-0 bg-white p-1">
                  <Image
                    width={44}
                    height={44}
                    src={activeCompany.data.logoUrl}
                    alt={`${activeCompany.data.name} logo`}
                    className="w-full h-full object-contain rounded-lg"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white leading-snug">
                    <a
                      href={activeCompany.data.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 [@media(hover:hover)]:hover:text-accent-text transition-colors"
                    >
                      <span>{activeCompany.data.name}</span>
                      <FiExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                    </a>
                  </h3>
                  <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-300">
                    {activeCompany.data.position}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {splitTechStack(activeCompany.data.techStack).map((tech) => (
                  <span
                    key={tech}
                    className="border border-gray-300/80 bg-gray-50/90 px-2 py-0.5 font-mono text-[11px] font-medium text-gray-700 dark:border-white/12 dark:bg-white/[0.05] dark:text-gray-200 rounded-md"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <ul className="space-y-2.5 pt-3 border-t border-gray-200/80 dark:border-white/10">
                {activeCompany.data.responsibilities.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-gray-700 dark:text-gray-200"
                  >
                    <span className="w-1.5 h-1.5 mt-2 rounded-full bg-accent shrink-0" />
                    <div className="min-w-0 flex-1">
                      <InlineMarkdown text={item} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* 2. SERVER RACK: AI & Cloud Skills Matrix */}
        {station === 'server_rack' && (
          <div className="space-y-3.5">
            {[
              {
                key: 'languages',
                icon: FiCode,
                cat: t.skills.languages,
              },
              {
                key: 'frameworks',
                icon: FiLayers,
                cat: t.skills.frameworks,
              },
              {
                key: 'tools',
                icon: FiTool,
                cat: t.skills.tools,
              },
            ].map(({ key, icon: BladeIcon, cat }) => (
              <div
                key={key}
                className="rounded-xl border border-gray-300/70 dark:border-white/10 bg-[var(--bg-card)]/75 p-4"
              >
                <div className="flex items-center gap-2 pb-3 mb-3 border-b border-gray-200/80 dark:border-white/10">
                  <BladeIcon className="w-4 h-4 text-accent-text" />
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    {cat.title}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cat.value.map((skill) => {
                    const Icon = getSkillIcon(skill);
                    return (
                      <SkillTag
                        key={skill}
                        icon={<Icon className="w-3.5 h-3.5 text-accent-text" />}
                      >
                        {skill}
                      </SkillTag>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 3. VINYL & ARCADE: Live 24/7 Lo-Fi & Chillhop Vinyl Radio */}
        {station === 'vinyl_arcade' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-gray-300/70 dark:border-white/10 bg-[var(--bg-card)]/75 p-4 space-y-3.5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-accent/15 border border-accent/30 text-accent-text flex items-center justify-center shrink-0">
                  <FiDisc
                    className={cn(
                      'w-5 h-5',
                      beatPlaying && 'animate-spin motion-reduce:animate-none'
                    )}
                  />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    {t.immersive.vinyl.title}
                  </h3>
                  <p className="text-xs font-mono text-accent-text">
                    {t.immersive.vinyl.arcadeTag}
                  </p>
                </div>
              </div>

              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                {t.immersive.vinyl.description}
              </p>

              {/* Curated 24/7 Lo-Fi & Chillhop Radio Crate */}
              <div className="grid grid-cols-1 gap-1.5">
                {LOFI_RADIO_STATIONS.map((ch, idx) => {
                  const selected = idx === radioStationIdx;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onSelectRadioStation(idx)}
                      aria-pressed={selected}
                      className={cn(
                        'w-full px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                        selected
                          ? 'bg-accent/15 border-accent/45 text-gray-900 dark:text-white'
                          : 'bg-background/50 border-[var(--card-border)] text-gray-600 dark:text-gray-300 [@media(hover:hover)]:hover:border-accent/40'
                      )}
                    >
                      <span className="text-xs font-semibold truncate">
                        {ch.name}
                      </span>
                      <span className="text-[11px] font-mono text-accent-text shrink-0">
                        {ch.genre}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onToggleBeat}
                className="w-full brutal-btn brutal-btn-accent rounded-xl min-h-11 px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2"
              >
                {beatPlaying ? (
                  <>
                    <FiPause className="w-4 h-4" />
                    <span>{t.immersive.vinyl.pauseBeat}</span>
                  </>
                ) : (
                  <>
                    <FiPlay className="w-4 h-4" />
                    <span>{t.immersive.vinyl.playBeat}</span>
                  </>
                )}
              </button>
            </div>

            <div className="rounded-xl border border-gray-300/70 dark:border-white/10 bg-[var(--bg-card)]/75 p-4">
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                {t.intro.introduction}
              </p>
              <dl className="grid grid-cols-3 gap-3 pt-3 border-t border-gray-200/80 dark:border-white/10">
                {t.intro.stats.map((stat) => (
                  <div key={stat.label}>
                    <dt className="text-[11px] text-gray-500 dark:text-gray-400">
                      {stat.label}
                    </dt>
                    <dd className="text-xl font-bold font-mono text-gray-900 dark:text-white tabular-nums">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
