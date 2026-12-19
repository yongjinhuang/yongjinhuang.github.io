'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HiOutlineBars3, HiOutlineXMark } from 'react-icons/hi2';
import { ThemeToggle, ColorSchemePicker } from '@/components/theme';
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

  const [activeSection, setActiveSection] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const navRef = useRef<HTMLDivElement>(null);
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
  }, []);

  // Scroll-spy for home page sections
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
  }, [navItems, pathname]);

  // Close mobile menu on Escape or outside click
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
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
      aria-label={lang === 'zh' ? '主导航' : 'Primary navigation'}
      className="fixed w-full top-0 z-50 transition-colors duration-300"
    >
      <div ref={navRef} className="max-w-6xl mx-auto px-4 sm:px-6 pt-3 md:pt-4">
        <div className="glass-card rounded-xl relative px-4 py-2.5 md:px-5 md:py-3">
          {/* Top Scroll Progress Bar */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] rounded-t-xl overflow-hidden"
          >
            <div
              ref={progressBarRef}
              className="h-full bg-accent origin-left will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>

          <div className="flex justify-between items-center">
            {/* Logo + Language */}
            <div className="flex items-center gap-3 md:gap-4">
              <Link
                href={`/${lang}`}
                aria-label={lang === 'zh' ? '返回首页' : 'Back to home'}
                className="brutal-btn brutal-btn-accent rounded-lg px-3 py-1 text-base md:text-lg font-extrabold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                YH
              </Link>
              <LanguageSelector />
            </div>

            {/* Desktop Nav Links + Actions */}
            <div className="flex items-center gap-2 md:gap-5">
              <div className="hidden md:flex items-center gap-1 lg:gap-2">
                {navItems.map((item) => {
                  const isActive = activeSection === item.id;

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative px-3 py-1.5 rounded-md text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        isActive
                          ? 'text-accent bg-accent/10'
                          : 'text-gray-800 dark:text-gray-100 hover:text-accent hover:bg-gray-100/70 dark:hover:bg-white/5'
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

              <div className="flex items-center gap-2 md:gap-3">
                <ColorSchemePicker />
                <ThemeToggle />

                {/* Mobile Menu Button */}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center bg-white dark:bg-surface-dark border-2 border-gray-200 dark:border-white/15 text-gray-700 dark:text-gray-200 hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-200"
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
                    <HiOutlineXMark aria-hidden="true" className="h-5 w-5" />
                  ) : (
                    <HiOutlineBars3 aria-hidden="true" className="h-5 w-5" />
                  )}
                </button>
              </div>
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
              <div className="pt-3 mt-3 border-t border-gray-200 dark:border-white/10 flex flex-col gap-1">
                {navItems.map((item) => {
                  const isActive = activeSection === item.id;

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        isActive
                          ? 'bg-accent/15 text-accent'
                          : 'text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-accent'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full bg-accent"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
