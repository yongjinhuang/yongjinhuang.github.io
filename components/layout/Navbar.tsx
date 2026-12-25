'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FiBox, FiMenu, FiX } from 'react-icons/fi';
import {
  ThemeToggle,
  ColorSchemePicker,
  usePortfolioView,
} from '@/components/theme';
import { useIsomorphicLayoutEffect } from '@/lib/use-isomorphic-layout-effect';
import { LanguageSelector } from './LanguageSelector';
import type { NavTranslations } from '@/types';

interface NavbarProps {
  nav: NavTranslations;
}

interface NavItem {
  id: string;
  label: string;
  href: string;
}

export function Navbar({ nav }: NavbarProps) {
  const pathname = usePathname() || '/en';
  const segments = pathname.split('/').filter(Boolean);
  const lang = segments[0] === 'zh' ? 'zh' : 'en';

  const {
    viewMode,
    webglAvailable,
    setViewMode,
    activeStation,
    setActiveStation,
  } = usePortfolioView();
  const [activeSection, setActiveSection] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const navRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const intersectingIdsRef = useRef<Set<string>>(new Set());

  const navItems = useMemo<NavItem[]>(
    () => [
      {
        id: 'experience',
        label: nav.experience,
        href: '#experience',
      },
      {
        id: 'skills',
        label: nav.skills,
        href: '#skills',
      },
    ],
    [nav.experience, nav.skills]
  );

  // Track top scroll progress bar without React re-renders (sync before paint on refresh)
  useIsomorphicLayoutEffect(() => {
    let rafId = 0;

    const updateScrollProgress = () => {
      rafId = 0;
      const el = progressBarRef.current;
      if (!el) return;
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      el.style.transform = `scaleX(${ratio})`;
    };

    const handleScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateScrollProgress);
      }
    };

    updateScrollProgress();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [viewMode]);

  // Scroll-spy for home page sections (re-binds when switching between 3D and Classic DOM trees)
  useEffect(() => {
    const sectionIds = navItems.map((item) => item.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const intersectingIds = intersectingIdsRef.current;
    intersectingIds.clear();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            intersectingIds.add(entry.target.id);
          } else {
            intersectingIds.delete(entry.target.id);
          }
        }

        const nextActive =
          sectionIds.find((id) => intersectingIds.has(id)) ?? '';
        setActiveSection(nextActive);
      },
      {
        rootMargin: '-20% 0px -55% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      intersectingIds.clear();
    };
  }, [navItems, pathname, viewMode]);

  // Close mobile menu on Escape or outside click
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [mobileMenuOpen]);

  return (
    <nav
      ref={navRef}
      aria-label={lang === 'zh' ? '主导航' : 'Primary navigation'}
      className="fixed inset-x-0 top-0 z-50 bg-background/85 backdrop-blur-md border-b border-gray-200/80 dark:border-white/10 transition-colors duration-300"
    >
      <div className="relative">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Logo + Language */}
          <div className="flex items-center gap-1 sm:gap-2.5">
            <Link
              href={`/${lang}`}
              aria-label={lang === 'zh' ? '返回首页' : 'Back to home'}
              className="shrink-0 inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg bg-[var(--bg-card)] border border-[var(--card-border)] text-sm sm:text-base font-bold tracking-tight text-gray-900 dark:text-white [@media(hover:hover)]:hover:border-accent/50 active:scale-[0.985] transition-[transform,border-color,color,background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span>YH</span>
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-accent"
              />
            </Link>
            <LanguageSelector />
          </div>

          {/* Desktop Nav Links + Actions */}
          <div className="flex items-center gap-2 md:gap-5">
            <div className="hidden md:flex items-center gap-1 lg:gap-2">
              {navItems.map((item) => {
                const stationForNav =
                  item.id === 'experience' ? 'workstation' : 'server_rack';
                const isActive =
                  viewMode === 'immersive'
                    ? activeStation === stationForNav
                    : activeSection === item.id;

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={(e) => {
                      if (viewMode === 'immersive') {
                        e.preventDefault();
                        setActiveStation(
                          activeStation === stationForNav
                            ? 'overview'
                            : stationForNav
                        );
                      }
                    }}
                    className={`relative px-3 py-1.5 rounded-md text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                      isActive
                        ? 'text-accent-text bg-accent/10'
                        : 'text-gray-700 dark:text-gray-200 [@media(hover:hover)]:hover:text-accent-text [@media(hover:hover)]:hover:bg-gray-100/80 dark:[@media(hover:hover)]:hover:bg-white/5'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-accent rounded-full" />
                    )}
                  </Link>
                );
              })}
            </div>

            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {/* Dual-Mode Presentation Switcher (3D Immersive vs Classic Dossier) */}
              {webglAvailable && (
                <div
                  role="group"
                  aria-label={nav.viewMode.groupLabel}
                  className="shrink-0 inline-flex items-center h-9 p-0.5 rounded-lg bg-gray-100/90 dark:bg-white/5 border border-[var(--card-border)]"
                >
                  <button
                    type="button"
                    data-view-pill="immersive"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setViewMode('immersive');
                    }}
                    aria-pressed={viewMode === 'immersive'}
                    aria-label={nav.viewMode.immersiveAria}
                    className={`h-full min-w-[30px] sm:min-w-0 px-2 sm:px-2.5 rounded-md text-xs font-mono leading-none inline-flex items-center justify-center gap-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      viewMode === 'immersive'
                        ? 'bg-accent text-accent-foreground font-bold'
                        : 'font-medium text-gray-600 dark:text-gray-300 [@media(hover:hover)]:hover:text-accent-text'
                    }`}
                  >
                    <FiBox
                      aria-hidden="true"
                      className="hidden sm:inline w-3 h-3 shrink-0"
                    />
                    <span>{nav.viewMode.immersive}</span>
                  </button>
                  <button
                    type="button"
                    data-view-pill="classic"
                    onClick={() => setViewMode('classic')}
                    aria-pressed={viewMode === 'classic'}
                    aria-label={nav.viewMode.classicAria}
                    className={`h-full min-w-[30px] sm:min-w-0 px-2 sm:px-2.5 rounded-md text-xs font-sans leading-none inline-flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      viewMode === 'classic'
                        ? 'bg-accent text-accent-foreground font-bold'
                        : 'font-medium text-gray-600 dark:text-gray-300 [@media(hover:hover)]:hover:text-accent-text'
                    }`}
                  >
                    <span>{nav.viewMode.classic}</span>
                  </button>
                </div>
              )}

              <ColorSchemePicker />
              <ThemeToggle />

              {/* Mobile Menu Button (hidden via CSS in 3D mode where bottom dock handles station nav) */}
              <button
                ref={menuButtonRef}
                type="button"
                data-classic-menu-btn=""
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="shrink-0 md:hidden w-9 h-9 rounded-lg inline-flex items-center justify-center bg-[var(--bg-card)] border border-[var(--card-border)] text-gray-700 dark:text-gray-200 [@media(hover:hover)]:hover:border-accent/50 [@media(hover:hover)]:hover:text-accent-text active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-[transform,border-color,color,background-color] duration-200"
                aria-label={
                  lang === 'zh'
                    ? mobileMenuOpen
                      ? '关闭导航菜单'
                      : '打开导航菜单'
                    : mobileMenuOpen
                      ? 'Close navigation menu'
                      : 'Open navigation menu'
                }
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? (
                  <FiX aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <FiMenu aria-hidden="true" className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Scroll Progress Bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="h-full bg-accent origin-left will-change-transform"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      <div
        inert={!mobileMenuOpen || undefined}
        className={`md:hidden grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          mobileMenuOpen
            ? 'grid-rows-[1fr] opacity-100'
            : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden overscroll-contain">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 border-t border-gray-200/80 dark:border-white/10 flex flex-col gap-1">
            {navItems.map((item) => {
              const stationForNav =
                item.id === 'experience' ? 'workstation' : 'server_rack';
              const isActive =
                viewMode === 'immersive'
                  ? activeStation === stationForNav
                  : activeSection === item.id;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(e) => {
                    if (viewMode === 'immersive') {
                      e.preventDefault();
                      setActiveStation(stationForNav);
                    }
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-between min-h-11 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isActive
                      ? 'bg-accent/10 text-accent-text'
                      : 'text-gray-800 dark:text-gray-100 [@media(hover:hover)]:hover:bg-gray-100 dark:[@media(hover:hover)]:hover:bg-white/10 [@media(hover:hover)]:hover:text-accent-text'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-accent"
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
