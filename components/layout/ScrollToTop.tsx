'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { FiArrowUp } from 'react-icons/fi';

export function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const pathname = usePathname();
  const isZh = pathname?.startsWith('/zh') ?? false;

  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > 300);
    };

    toggleVisibility();
    window.addEventListener('scroll', toggleVisibility, { passive: true });
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-hidden={!isVisible || undefined}
      tabIndex={isVisible ? 0 : -1}
      className={`fixed bottom-5 right-5 md:bottom-8 md:right-8 w-11 h-11 rounded-xl flex items-center justify-center bg-[var(--bg-card)] border border-[var(--card-border)] shadow-[var(--card-shadow)] text-gray-700 dark:text-gray-200 [@media(hover:hover)]:hover:border-accent/50 [@media(hover:hover)]:hover:text-accent-text [@media(hover:hover)]:hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-[opacity,transform,box-shadow,background-color,border-color,color] duration-200 z-50 ${
        isVisible
          ? 'opacity-100 scale-100 pointer-events-auto'
          : 'opacity-0 scale-90 pointer-events-none'
      }`}
      aria-label={isZh ? '返回顶部' : 'Scroll to top'}
    >
      <FiArrowUp aria-hidden="true" className="w-5 h-5" />
    </button>
  );
}
