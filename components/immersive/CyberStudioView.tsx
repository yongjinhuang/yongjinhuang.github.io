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

  const closeStationToOverview = () => {
    setActiveStation('overview');
    requestAnimationFrame(() => {
      dockButtonRefs.current.overview?.focus();
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeStation !== 'overview') {
        setActiveStation('overview');
        requestAnimationFrame(() => {
          dockButtonRefs.current.overview?.focus();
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
      className="fixed inset-0 top-16 z-10 overflow-hidden select-none bg-[#ebeef4] dark:bg-[#0b0d13]"
    >
      <canvas
        ref={canvasRef}
        className={cn(
          'block w-full h-full touch-none transition-opacity duration-500',
          isReady ? 'opacity-100' : 'opacity-0'
        )}
      />

      {!isReady && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="immersive-glass rounded-full px-4 py-2 text-xs font-mono text-gray-700 dark:text-gray-200 flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-accent animate-ping" />
            <span>{t.immersive.subtitle}</span>
          </div>
        </div>
      )}

      {/* 3 Spacious Non-Overlapping Spatial Hotspot Pins (Vinyl / Experience / Skills) */}
      <div
        inert={!isReady || activeStation !== 'overview' || undefined}
        className="pointer-events-none absolute inset-0 overflow-hidden z-20"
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
              onClick={() => setActiveStation(id)}
              aria-label={t.immersive.stations[id]}
              style={{ opacity: 0, visibility: 'hidden', left: 0, top: 0 }}
              className={cn(
                'absolute left-0 top-0 min-h-9 px-2.5 sm:px-3 py-1.5 rounded-full immersive-glass text-xs font-semibold text-gray-900 dark:text-white inline-flex items-center gap-1.5 shadow-lg will-change-transform transition-[opacity,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                isHovered && 'border-accent ring-2 ring-accent/40'
              )}
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
              </span>
              <PinIcon className="w-3.5 h-3.5 text-accent-text shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">
                {t.immersive.stations[id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Top-Left Identity + Tooltip Actions + Integrated Contact Card */}
      <StudioIdentityCard
        t={t}
        locale={locale}
        hiddenOnMobileWhenZoomed={activeStation !== 'overview'}
      />

      {/* Concise Interaction Hint Pill (Top Right on Desktop) */}
      {activeStation === 'overview' && (
        <div className="hidden lg:flex pointer-events-none absolute right-5 top-5 z-20 immersive-glass rounded-full px-3 py-1.5 text-xs font-mono text-gray-600 dark:text-gray-300">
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
      <div className="absolute inset-x-2 bottom-3 sm:bottom-5 z-30 flex justify-center pointer-events-none">
        <div className="pointer-events-auto immersive-glass rounded-2xl p-1.5 flex items-center gap-1 max-w-full overflow-x-auto scrollbar-thin shadow-xl">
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
                onClick={() => setActiveStation(id)}
                aria-pressed={active}
                className={cn(
                  'min-h-10 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shrink-0',
                  active
                    ? 'bg-accent text-accent-foreground font-bold'
                    : 'text-gray-700 dark:text-gray-200 [@media(hover:hover)]:hover:bg-gray-200/60 dark:[@media(hover:hover)]:hover:bg-white/10'
                )}
              >
                <DockIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.immersive.stations[id]}</span>
              </button>
            );
          })}

          <div className="h-5 w-px bg-gray-300/80 dark:bg-white/15 mx-0.5 shrink-0" />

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
              'min-h-10 w-10 rounded-xl inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shrink-0',
              beatPlaying
                ? 'bg-accent/20 text-accent-text border border-accent/40'
                : 'text-gray-600 dark:text-gray-300 [@media(hover:hover)]:hover:bg-gray-200/60 dark:[@media(hover:hover)]:hover:bg-white/10'
            )}
          >
            {beatPlaying ? (
              <FiVolume2 className="w-4 h-4" />
            ) : (
              <FiVolumeX className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CyberStudioView;
