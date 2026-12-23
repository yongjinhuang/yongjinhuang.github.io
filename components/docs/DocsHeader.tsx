'use client';

import { memo, useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  HiBars3,
  HiXMark,
  HiChevronLeft,
  HiChevronRight,
  HiChevronDown,
  HiArrowDownTray,
  HiListBullet,
  HiArrowLeft,
  HiMagnifyingGlass,
  HiEllipsisHorizontal,
  HiBars3BottomLeft,
  HiCheck,
  HiSpeakerWave,
  HiArrowsPointingOut,
  HiQuestionMarkCircle,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import { PORTFOLIO_LOCALE_STORAGE_KEY } from '@/app/i18n/settings';
import { ThemeToggle, ColorSchemePicker } from '@/components/theme';
import { CODE_THEMES, type CodeThemeId } from '@/lib/docs/code-themes';
import { useDismissablePopover } from '@/lib/docs/hooks/useDismissablePopover';
import {
  FONT_OPTIONS,
  FONT_SIZE_META,
  FONT_SIZE_ORDER,
  PAPER_OPTIONS,
  type ReaderAppearancePrefs,
} from '@/lib/docs/reader-appearance';
import { ReaderAppearancePicker } from './ReaderAppearancePicker';
import { VaultIconGlyph } from './VaultPicker';

interface DocsHeaderProps {
  readonly mobileSidebarOpen: boolean;
  readonly onToggleMobileSidebar: () => void;
  readonly leftPanelOpen: boolean;
  readonly onToggleLeftPanel: () => void;
  readonly rightPanelOpen: boolean;
  readonly onToggleRightPanel: () => void;
  readonly onToggleZenMode: () => void;
  readonly activeVaultName: string;
  readonly activeVaultLabel: string;
  readonly activeCategoryLabel: string;
  readonly activeFileTitle?: string;
  readonly appearance: ReaderAppearancePrefs;
  readonly onAppearanceChange: (patch: Partial<ReaderAppearancePrefs>) => void;
  readonly codeTheme: CodeThemeId;
  readonly onCodeThemeChange: (theme: CodeThemeId) => void;
  readonly codeWrap: boolean;
  readonly onToggleCodeWrap: () => void;
  readonly audioOpen: boolean;
  readonly onToggleAudio: () => void;
  readonly onOpenSearch: () => void;
  readonly onOpenShortcuts: () => void;
  readonly onExportPdf: () => void;
}

export const DocsHeader = memo(function DocsHeader({
  mobileSidebarOpen,
  onToggleMobileSidebar,
  leftPanelOpen,
  onToggleLeftPanel,
  rightPanelOpen,
  onToggleRightPanel,
  onToggleZenMode,
  activeVaultName,
  activeVaultLabel,
  activeCategoryLabel,
  activeFileTitle,
  appearance,
  onAppearanceChange,
  codeTheme,
  onCodeThemeChange,
  codeWrap,
  onToggleCodeWrap,
  audioOpen,
  onToggleAudio,
  onOpenSearch,
  onOpenShortcuts,
  onExportPdf,
}: DocsHeaderProps) {
  const [portfolioHref, setPortfolioHref] = useState('/en');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const handleCloseMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PORTFOLIO_LOCALE_STORAGE_KEY);
      if (saved === 'zh' || saved === 'en') {
        setPortfolioHref(`/${saved}`);
        return;
      }
      if (navigator.language?.toLowerCase().startsWith('zh')) {
        setPortfolioHref('/zh');
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useDismissablePopover({
    isOpen: mobileMenuOpen,
    containerRef: mobileMenuRef,
    triggerRef: mobileMenuTriggerRef,
    onClose: handleCloseMobileMenu,
    stopEscapePropagation: true,
  });

  return (
    <header className="h-12 shrink-0 border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:px-3.5 flex items-center justify-between gap-1.5 sm:gap-3 z-50">
      {/* Left: Mobile Drawer Toggle + Portfolio Back Link + Context / Breadcrumb */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-expanded={mobileSidebarOpen}
          className="lg:hidden w-11 h-11 sm:w-8 sm:h-8 shrink-0 inline-flex items-center justify-center rounded-lg border border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent hover:text-accent-text active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,border-color,background-color]"
          aria-label={mobileSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        >
          {mobileSidebarOpen ? (
            <HiXMark aria-hidden="true" className="w-4 h-4" />
          ) : (
            <HiBars3 aria-hidden="true" className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleLeftPanel}
          aria-expanded={leftPanelOpen}
          className="hidden lg:inline-flex w-8 h-8 shrink-0 items-center justify-center rounded-lg border border-[var(--docs-border)] text-[var(--docs-muted-fg)] hover:border-accent hover:text-accent-text active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,border-color,background-color]"
          title={leftPanelOpen ? 'Hide sidebar ([)' : 'Show sidebar ([)'}
          aria-label={leftPanelOpen ? 'Hide sidebar' : 'Show sidebar'}
        >
          {leftPanelOpen ? (
            <HiChevronLeft aria-hidden="true" className="w-4 h-4" />
          ) : (
            <HiChevronRight aria-hidden="true" className="w-4 h-4" />
          )}
        </button>

        <Link
          href={portfolioHref}
          className="hidden sm:inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold bg-[var(--docs-canvas-bg)] border border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent hover:text-accent-text active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,border-color,background-color] shrink-0"
          title="Back to Portfolio"
          aria-label="Back to Portfolio"
        >
          <HiArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Portfolio</span>
        </Link>

        {/* Mobile Vault & Document Identity Trigger (< md) */}
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="md:hidden min-h-11 sm:min-h-8 flex items-center gap-1.5 min-w-0 flex-1 px-2 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,background-color] text-left"
          title={`${activeVaultLabel}${activeFileTitle ? ` — ${activeFileTitle}` : ''}`}
        >
          <VaultIconGlyph
            vaultName={activeVaultName}
            className="w-4 h-4 text-accent-text shrink-0"
          />
          <span className="truncate text-xs font-semibold text-[var(--docs-heading-fg)]">
            {activeFileTitle || activeVaultLabel}
          </span>
          <HiChevronDown
            aria-hidden="true"
            className="w-3 h-3 text-[var(--docs-muted-fg)] shrink-0"
          />
        </button>

        <div className="h-4 w-px bg-[var(--docs-border)] hidden md:block shrink-0" />

        {/* Desktop Breadcrumb (>= md) */}
        <nav
          aria-label="Breadcrumb"
          className="hidden md:flex items-center gap-1.5 text-xs text-[var(--docs-muted-fg)] min-w-0"
        >
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                onToggleMobileSidebar();
              } else {
                onToggleLeftPanel();
              }
            }}
            className="inline-flex items-center gap-1.5 text-[var(--docs-heading-fg)] font-sans font-bold hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded shrink-0 transition-colors"
            title="Toggle vault sidebar ([)"
          >
            <VaultIconGlyph
              vaultName={activeVaultName}
              className="w-4 h-4 text-accent-text"
            />
            <span className="truncate max-w-[160px] xl:max-w-[210px]">
              {activeVaultLabel}
            </span>
          </button>
          {activeCategoryLabel && (
            <>
              <span
                aria-hidden="true"
                className="text-[var(--docs-muted-fg)]/45 select-none"
              >
                /
              </span>
              <span className="truncate max-w-[140px] xl:max-w-[180px] text-[var(--docs-muted-fg)] font-sans">
                {activeCategoryLabel}
              </span>
            </>
          )}
          {activeFileTitle && (
            <>
              <span
                aria-hidden="true"
                className="text-[var(--docs-muted-fg)]/45 select-none"
              >
                /
              </span>
              <span
                aria-current="page"
                title={activeFileTitle}
                className="truncate max-w-[180px] xl:max-w-[280px] text-[var(--docs-heading-fg)] font-sans font-medium"
              >
                {activeFileTitle}
              </span>
            </>
          )}
        </nav>
      </div>

      {/* Right: Global Search + Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Global Search Button */}
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search across all vaults (Cmd+K)"
          title="Search all vaults (⌘K)"
          className="w-11 h-11 sm:w-auto sm:h-8 sm:px-2.5 rounded-lg inline-flex items-center justify-center gap-2 text-xs font-medium bg-[var(--docs-canvas-bg)] border border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent hover:text-accent-text active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,border-color,background-color]"
        >
          <HiMagnifyingGlass aria-hidden="true" className="w-4 h-4 shrink-0" />
          <span className="hidden lg:inline text-[var(--docs-muted-fg)]">
            Search…
          </span>
          <kbd
            aria-hidden="true"
            className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] font-mono rounded bg-black/[0.04] dark:bg-white/10 border border-[var(--docs-border)] text-[var(--docs-muted-fg)]"
          >
            ⌘K
          </kbd>
        </button>

        {/* Desktop Reading Tools (>= sm) */}
        <div className="hidden sm:flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioOpen}
            aria-label={
              audioOpen ? 'Close audio reader' : 'Read document aloud'
            }
            title="Read document aloud (⌥L)"
            className={cn(
              'inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-medium active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,background-color]',
              audioOpen
                ? 'bg-accent/15 text-accent-text font-semibold'
                : 'text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-black/5 dark:hover:bg-white/5'
            )}
          >
            <HiSpeakerWave aria-hidden="true" className="w-4 h-4" />
            <span className="hidden xl:inline">Read aloud</span>
          </button>

          <ReaderAppearancePicker
            appearance={appearance}
            onChange={onAppearanceChange}
            codeTheme={codeTheme}
            onCodeThemeChange={onCodeThemeChange}
            codeWrap={codeWrap}
            onToggleCodeWrap={onToggleCodeWrap}
          />

          <button
            type="button"
            onClick={onToggleZenMode}
            aria-label="Enter Zen focus mode"
            title="Zen Focus Mode (\)"
            className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,background-color]"
          >
            <HiArrowsPointingOut aria-hidden="true" className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            aria-label="Export current document to PDF"
            className="inline-flex items-center gap-1 h-8 px-2 rounded-lg text-xs font-medium text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,background-color]"
            title="Export current document to PDF"
          >
            <HiArrowDownTray aria-hidden="true" className="w-4 h-4" />
            <span className="hidden xl:inline">PDF</span>
          </button>

          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts (?)"
            title="Keyboard shortcuts (?)"
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,background-color]"
          >
            <HiQuestionMarkCircle aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>

        <div className="h-4 w-px bg-[var(--docs-border)] mx-0.5 hidden sm:block" />

        <div className="hidden sm:flex items-center gap-1.5">
          <ColorSchemePicker variant="docs" />
          <ThemeToggle variant="docs" />
        </div>

        {/* Mobile Secondary Reading Menu (< sm) */}
        <div ref={mobileMenuRef} className="relative sm:hidden">
          <button
            ref={mobileMenuTriggerRef}
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-haspopup="dialog"
            aria-label="More reading options"
            className="w-11 h-11 rounded-lg inline-flex items-center justify-center bg-[var(--docs-canvas-bg)] border border-[var(--docs-border)] text-[var(--docs-heading-fg)] hover:border-accent hover:text-accent-text active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,border-color,background-color]"
          >
            <HiEllipsisHorizontal aria-hidden="true" className="w-5 h-5" />
          </button>

          {mobileMenuOpen && (
            <div
              role="dialog"
              aria-label="Reading options"
              className="absolute right-0 top-full mt-1.5 w-68 max-w-[calc(100vw-1.25rem)] max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-[var(--docs-heading-fg)] shadow-2xl p-3 z-50 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--docs-border)]">
                <Link
                  href={portfolioHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-lg text-xs font-semibold bg-black/[0.04] dark:bg-white/5 text-[var(--docs-body-fg)] hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  <HiArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                  Portfolio
                </Link>
                <div className="flex items-center gap-1.5">
                  <ColorSchemePicker variant="docs" />
                  <ThemeToggle variant="docs" />
                </div>
              </div>

              {/* Mobile Typography Quick Controls */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[var(--docs-muted-fg)]">
                  Typeface & size
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {FONT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={appearance.fontFamily === opt.id}
                      onClick={() => onAppearanceChange({ fontFamily: opt.id })}
                      className={cn(
                        'min-h-11 py-2 rounded-lg text-xs font-semibold border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
                        appearance.fontFamily === opt.id
                          ? 'border-accent bg-accent/10 text-accent-text'
                          : 'border-[var(--docs-border)] text-[var(--docs-body-fg)]'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {FONT_SIZE_ORDER.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      aria-label={`Set font size to ${FONT_SIZE_META[sz].label}`}
                      aria-pressed={appearance.fontSize === sz}
                      onClick={() => onAppearanceChange({ fontSize: sz })}
                      className={cn(
                        'min-h-11 py-2 rounded-md text-[11px] font-mono font-semibold border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
                        appearance.fontSize === sz
                          ? 'border-accent bg-accent/10 text-accent-text'
                          : 'border-[var(--docs-border)] text-[var(--docs-muted-fg)]'
                      )}
                      title={FONT_SIZE_META[sz].label}
                    >
                      {FONT_SIZE_META[sz].shortLabel}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {PAPER_OPTIONS.map((paper) => (
                    <button
                      key={paper.id}
                      type="button"
                      aria-pressed={appearance.paperTheme === paper.id}
                      onClick={() =>
                        onAppearanceChange({ paperTheme: paper.id })
                      }
                      className={cn(
                        'min-h-11 py-2 rounded-md text-[10.5px] font-medium border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
                        appearance.paperTheme === paper.id
                          ? 'border-accent bg-accent/10 text-accent-text font-semibold'
                          : 'border-[var(--docs-border)] text-[var(--docs-muted-fg)]'
                      )}
                    >
                      {paper.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-px bg-[var(--docs-border)]" />

              <div className="space-y-0.5">
                <button
                  type="button"
                  aria-pressed={audioOpen}
                  onClick={() => {
                    onToggleAudio();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-11 px-2.5 py-2 rounded-lg flex items-center justify-between text-xs font-medium text-[var(--docs-body-fg)] hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <HiSpeakerWave
                      aria-hidden="true"
                      className="w-4 h-4 text-accent-text"
                    />
                    Read aloud
                  </span>
                  {audioOpen && (
                    <HiCheck
                      aria-hidden="true"
                      className="w-4 h-4 text-accent-text"
                    />
                  )}
                </button>

                <button
                  type="button"
                  aria-pressed={codeWrap}
                  onClick={() => {
                    onToggleCodeWrap();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-11 px-2.5 py-2 rounded-lg flex items-center justify-between text-xs font-medium text-[var(--docs-body-fg)] hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <HiBars3BottomLeft
                      aria-hidden="true"
                      className="w-4 h-4 text-accent-text"
                    />
                    Wrap Code Lines
                  </span>
                  {codeWrap && (
                    <HiCheck
                      aria-hidden="true"
                      className="w-4 h-4 text-accent-text"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onExportPdf();
                  }}
                  className="w-full min-h-11 px-2.5 py-2 rounded-lg flex items-center gap-2 text-xs font-medium text-[var(--docs-body-fg)] hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  <HiArrowDownTray
                    aria-hidden="true"
                    className="w-4 h-4 text-accent-text"
                  />
                  Export Document to PDF
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--docs-border)]">
                <span className="text-[11px] text-[var(--docs-muted-fg)]">
                  Code syntax
                </span>
                <select
                  value={codeTheme}
                  aria-label="Code syntax theme"
                  onChange={(e) => {
                    onCodeThemeChange(e.target.value as CodeThemeId);
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-11 px-2 rounded-lg text-xs font-medium bg-black/[0.04] dark:bg-white/10 border border-[var(--docs-border)] text-[var(--docs-heading-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {CODE_THEMES.map((t) => (
                    <option
                      key={t.id}
                      value={t.id}
                      className="bg-[var(--docs-elevated-bg)] text-[var(--docs-heading-fg)]"
                    >
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleRightPanel}
          aria-expanded={rightPanelOpen}
          className={cn(
            'hidden lg:inline-flex w-8 h-8 items-center justify-center rounded-lg border active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[transform,color,border-color,background-color]',
            rightPanelOpen
              ? 'border-accent/40 bg-accent/10 text-accent-text'
              : 'border-[var(--docs-border)] text-[var(--docs-muted-fg)] hover:border-accent hover:text-accent-text'
          )}
          title={
            rightPanelOpen
              ? 'Hide table of contents (])'
              : 'Show table of contents (])'
          }
          aria-label={
            rightPanelOpen ? 'Hide table of contents' : 'Show table of contents'
          }
        >
          <HiListBullet aria-hidden="true" className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
});
