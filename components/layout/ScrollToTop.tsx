'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { FaArrowUp } from 'react-icons/fa';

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
      className={`fixed bottom-5 right-5 md:bottom-8 md:right-8 w-11 h-11 md:w-12 md:h-12 rounded-xl flex items-center justify-center bg-white dark:bg-surface-dark border-3 border-black dark:border-white/20 shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.1)] text-gray-900 dark:text-white hover:bg-accent hover:border-black hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#000] hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[opacity,transform,box-shadow,background-color,border-color,color] duration-200 z-50 ${
        isVisible
          ? 'opacity-100 scale-100 pointer-events-auto'
          : 'opacity-0 scale-75 pointer-events-none'
      }`}
      aria-label={isZh ? '返回顶部' : 'Scroll to top'}
    >
      <FaArrowUp aria-hidden="true" className="text-base md:text-lg" />
    </button>
  );
}
