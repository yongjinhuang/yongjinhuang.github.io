'use client';

import { useEffect, useRef, useState } from 'react';
import {
  FiCpu,
  FiDisc,
  FiHome,
  FiMonitor,
  FiVolume2,
  FiVolumeX,
} from 'react-icons/fi';
import type { Locale } from '@/app/i18n/settings';
import { useColorScheme, usePortfolioView, useTheme } from '@/components/theme';
import { SCHEME_DARK_COLORS, SCHEME_DISPLAY_COLORS } from '@/lib/color-schemes';
import { CyberStudioSceneController } from '@/lib/three/cyber-studio-scene';
import {
  HOTSPOT_STATION_IDS,
  type StudioStationId,
} from '@/lib/three/studio-camera-presets';
import { cn } from '@/lib/utils';
import { StudioIdentityCard } from './StudioIdentityCard';
import { StudioStationDrawer } from './StudioStationDrawer';
import type { Translations } from '@/types';
import type { IconType } from 'react-icons';

const STATION_ICONS: Record<StudioStationId, IconType> = {
  overview: FiHome,
  workstation: FiMonitor,
  server_rack: FiCpu,
  vinyl_arcade: FiDisc,
};

export interface CyberStudioViewProps {
  readonly t: Translations;
  readonly locale: Locale;
}

export function CyberStudioView({ t, locale }: CyberStudioViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<CyberStudioSceneController | null>(null);
  const pinElementsRef = useRef<
    Partial<Record<Exclude<StudioStationId, 'overview'>, HTMLElement | null>>
  >({});

  const { resolvedTheme } = useTheme();
  const { scheme } = useColorScheme();
  const { activeStation, setActiveStation, setViewMode } = usePortfolioView();

  const [isReady, setIsReady] = useState(false);
  const [hoveredPin, setHoveredPin] = useState<Exclude<
    StudioStationId,
    'overview'
  > | null>(null);
  const [beatPlaying, setBeatPlaying] = useState(false);
  const [radioStationIdx, setRadioStationIdx] = useState(0);

  const accentHex =
    resolvedTheme === 'dark'
      ? SCHEME_DARK_COLORS[scheme]
      : SCHEME_DISPLAY_COLORS[scheme];

  const bootRef = useRef({
    accentHex,
    resolvedTheme,
    setActiveStation,
    setViewMode,
  });

  useEffect(() => {
    bootRef.current = {
      accentHex,
      resolvedTheme,
      setActiveStation,
      setViewMode,
    };
  }, [accentHex, resolvedTheme, setActiveStation, setViewMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const {
      accentHex: initHex,
      resolvedTheme: initTheme,
      setActiveStation: selectStation,
      setViewMode: fallbackView,
    } = bootRef.current;

    const controller = new CyberStudioSceneController({
      canvas,
      initialTheme: initTheme,
      initialAccentHex: initHex,
      pinElementsRef,
      onReady: () => setIsReady(true),
      onSelectStation: (station) => selectStation(station),
      onHoverStation: (station) => setHoveredPin(station),
      onBeatStateChange: (playing, idx) => {
        setBeatPlaying(playing);
        setRadioStationIdx(idx);
      },
      onContextFailure: () => fallbackView('classic'),
    });

    controllerRef.current = controller;
    void controller.init();

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setStation(activeStation);
  }, [activeStation]);

  useEffect(() => {
    controllerRef.current?.setAccentColor(accentHex);
  }, [accentHex]);

  useEffect(() => {
    controllerRef.current?.setThemeMode(resolvedTheme);
  }, [resolvedTheme]);

  const dockButtonRefs = useRef<
    Partial<Record<StudioStationId, HTMLButtonElement | null>>
  >({});
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const selectStationWithTrigger = (
    next: StudioStationId,
    triggerEl?: HTMLElement | null
  ) => {
    if (next !== 'overview' && activeStation === 'overview') {
      lastTriggerRef.current =
        triggerEl ??
        (document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null);
    }
    setActiveStation(next);
  };

  const closeStationToOverview = () => {
    const restoreEl =
      lastTriggerRef.current && lastTriggerRef.current.isConnected
        ? lastTriggerRef.current
        : dockButtonRefs.current.overview;
    lastTriggerRef.current = null;
    setActiveStation('overview');
    requestAnimationFrame(() => {
      restoreEl?.focus();
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape' && activeStation !== 'overview') {
        const restoreEl =
          lastTriggerRef.current && lastTriggerRef.current.isConnected
            ? lastTriggerRef.current
            : dockButtonRefs.current.overview;
        lastTriggerRef.current = null;
        setActiveStation('overview');
        requestAnimationFrame(() => {
          restoreEl?.focus();
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeStation, setActiveStation]);

  const handleToggleBeat = () => {
    controllerRef.current?.toggleBeat();
  };

  const handleSelectRadioStation = (idx: number) => {
    controllerRef.current?.selectRadioStation(idx);
  };

  const dockIds: readonly StudioStationId[] = [
    'overview',
    'workstation',
    'server_rack',
    'vinyl_arcade',
  ];

  return (
    <div
      data-immersive-shell=""
      className="fixed inset-0 top-16 z-10 overflow-hidden bg-[var(--studio-bg)]"
    >
      <span className="sr-only" role="status" aria-live="polite">
        {isReady ? t.immersive.stations[activeStation] : ''}
      </span>

      <canvas
        ref={canvasRef}
        role="img"
        aria-label={
          locale === 'zh'
            ? '交互式 3D 工作室场景'
            : 'Interactive 3D studio scene'
        }
        className={cn(
          'block w-full h-full touch-none select-none transition-opacity duration-500',
          isReady ? 'opacity-100' : 'opacity-0'
        )}
      />

      {!isReady && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-4 pointer-events-none">
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto immersive-glass rounded-2xl px-4 py-3 text-xs font-medium text-gray-700 dark:text-gray-200 flex flex-col sm:flex-row items-center gap-3"
          >
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-3.5 h-3.5 rounded-full border-2 border-accent border-t-transparent animate-spin motion-reduce:animate-none shrink-0"
              />
              <span>{t.immersive.loading}</span>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('classic')}
              className="min-h-11 sm:min-h-8 px-3 py-1.5 rounded-lg border border-[var(--card-border)] bg-[var(--bg-card)] text-xs font-semibold text-accent-text [@media(hover:hover)]:hover:border-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
            >
              {t.immersive.switchToClassic}
            </button>
          </div>
        </div>
      )}

      {/* Top-Left Identity + Labeled Resume Action + Integrated Contact Card (first in DOM for h1 & Tab order) */}
      <StudioIdentityCard
        t={t}
        locale={locale}
        hiddenOnMobileWhenZoomed={activeStation !== 'overview'}
      />

      {/* 3 Spacious Non-Overlapping Spatial Hotspot Pins on >=640px (bottom dock serves mobile thumb zone) */}
      <div
        inert={!isReady || activeStation !== 'overview' || undefined}
        className="hidden sm:block pointer-events-none absolute inset-0 overflow-hidden z-20 select-none"
      >
        {HOTSPOT_STATION_IDS.map((id) => {
          const PinIcon = STATION_ICONS[id];
          const isHovered = hoveredPin === id;
          return (
            <button
              key={id}
              ref={(el) => {
                pinElementsRef.current[id] = el;
              }}
              type="button"
              onClick={(e) => selectStationWithTrigger(id, e.currentTarget)}
              aria-label={t.immersive.stations[id]}
              style={{ opacity: 0, visibility: 'hidden', left: 0, top: 0 }}
              className={cn(
                'absolute left-0 top-0 min-h-9 px-3 py-1.5 rounded-full immersive-glass text-xs font-semibold text-gray-900 dark:text-white inline-flex items-center gap-1.5 transition-[opacity,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                isHovered && 'border-accent ring-2 ring-accent/40'
              )}
            >
              <span
                aria-hidden="true"
                className="inline-flex rounded-full h-2 w-2 bg-accent shrink-0"
              />
              <PinIcon
                aria-hidden="true"
                className="w-3.5 h-3.5 text-accent-text shrink-0"
              />
              <span className="whitespace-nowrap">
                {t.immersive.stations[id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Concise Interaction Hint Pill (Top Right on Desktop) */}
      {activeStation === 'overview' && (
        <div className="hidden lg:flex pointer-events-none select-none absolute right-5 top-5 z-20 immersive-glass rounded-full px-3 py-1.5 text-xs font-mono text-gray-600 dark:text-gray-300">
          {t.immersive.stageHint}
        </div>
      )}

      {/* Focused Station Interactive Console */}
      {activeStation !== 'overview' && (
        <StudioStationDrawer
          station={activeStation}
          t={t}
          beatPlaying={beatPlaying}
          radioStationIdx={radioStationIdx}
          onToggleBeat={handleToggleBeat}
          onSelectRadioStation={handleSelectRadioStation}
          onClose={closeStationToOverview}
        />
      )}

      {/* Bottom Camera Preset & Live Vinyl Radio Dock */}
      <nav
        aria-label={
          locale === 'zh' ? '3D 工作室站点导航' : '3D studio stations'
        }
        className="absolute inset-x-2 bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-5 z-30 flex justify-center pointer-events-none select-none"
      >
        <div className="pointer-events-auto immersive-glass rounded-2xl p-1 sm:p-1.5 flex items-center gap-0.5 sm:gap-1 max-w-full overflow-x-auto scrollbar-thin">
          {dockIds.map((id) => {
            const DockIcon = STATION_ICONS[id];
            const active = activeStation === id;
            return (
              <button
                key={id}
                ref={(el) => {
                  dockButtonRefs.current[id] = el;
                }}
                type="button"
                onClick={(e) => selectStationWithTrigger(id, e.currentTarget)}
                aria-pressed={active}
                className={cn(
                  'min-h-11 sm:min-h-10 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shrink-0',
                  active
                    ? 'bg-accent text-accent-foreground font-bold'
                    : 'text-gray-700 dark:text-gray-200 [@media(hover:hover)]:hover:bg-gray-200/60 dark:[@media(hover:hover)]:hover:bg-white/10'
                )}
              >
                <DockIcon aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                <span>{t.immersive.stations[id]}</span>
              </button>
            );
          })}

          <div
            aria-hidden="true"
            className="h-5 w-px bg-gray-300/80 dark:bg-white/15 mx-0.5 shrink-0"
          />

          <button
            type="button"
            onClick={handleToggleBeat}
            aria-pressed={beatPlaying}
            aria-label={
              beatPlaying
                ? t.immersive.vinyl.pauseBeat
                : t.immersive.vinyl.playBeat
            }
            title={
              beatPlaying
                ? t.immersive.vinyl.pauseBeat
                : t.immersive.vinyl.playBeat
            }
            className={cn(
              'min-h-11 w-11 sm:min-h-10 sm:w-10 rounded-xl inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shrink-0',
              beatPlaying
                ? 'bg-accent/20 text-accent-text border border-accent/40'
                : 'text-gray-600 dark:text-gray-300 [@media(hover:hover)]:hover:bg-gray-200/60 dark:[@media(hover:hover)]:hover:bg-white/10'
            )}
          >
            {beatPlaying ? (
              <FiVolume2 aria-hidden="true" className="w-4 h-4" />
            ) : (
              <FiVolumeX aria-hidden="true" className="w-4 h-4" />
            )}
          </button>
        </div>
      </nav>
    </div>
  );
}

export default CyberStudioView;
