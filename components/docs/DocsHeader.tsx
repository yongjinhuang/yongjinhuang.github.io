'use client';

import { useState, useEffect, useRef } from 'react';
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
  HiArrowsPointingIn,
  HiQuestionMarkCircle,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import { ThemeToggle, ColorSchemePicker } from '@/components/theme';
import { CODE_THEMES, type CodeThemeId } from '@/lib/docs/code-themes';
import {
  FONT_SIZE_ORDER,
  FONT_SIZE_META,
  ReaderAppearancePicker,
  type ReaderAppearancePrefs,
  type ReaderFontFamily,
  type ReaderPaperTheme,
} from './ReaderAppearancePicker';
import { VaultIconGlyph } from './VaultPicker';

interface DocsHeaderProps {
  readonly mobileSidebarOpen: boolean;
  readonly onToggleMobileSidebar: () => void;
  readonly leftPanelOpen: boolean;
  readonly onToggleLeftPanel: () => void;
  readonly rightPanelOpen: boolean;
  readonly onToggleRightPanel: () => void;
  readonly zenMode: boolean;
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

export function DocsHeader({
  mobileSidebarOpen,
  onToggleMobileSidebar,
  leftPanelOpen,
  onToggleLeftPanel,
  rightPanelOpen,
  onToggleRightPanel,
  zenMode,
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

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('portfolio-locale');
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

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(e.target as Node)
      ) {
        setMobileMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [mobileMenuOpen]);

  return (
    <header className="h-12 shrink-0 border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:px-3.5 flex items-center justify-between gap-1.5 sm:gap-3 z-50">
      {/* Left: Mobile Drawer Toggle + Portfolio Back Link + Context / Breadcrumb */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-expanded={mobileSidebarOpen}
          className="lg:hidden w-10 h-10 sm:w-8 sm:h-8 shrink-0 inline-flex items-center justify-center rounded-lg border border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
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
          className="hidden lg:inline-flex w-8 h-8 shrink-0 items-center justify-center rounded-lg border border-[var(--docs-border)] text-[var(--docs-muted-fg)] hover:border-accent hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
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
          className="hidden sm:inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold bg-[var(--docs-canvas-bg)] border border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors shrink-0"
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
          className="md:hidden flex items-center gap-1.5 min-w-0 flex-1 px-2 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors text-left"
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
          className="hidden md:flex items-center gap-1.5 text-xs text-[var(--docs-muted-fg)] min-w-0 font-mono"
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
              <span aria-hidden="true">/</span>
              <span className="truncate max-w-[140px] xl:max-w-[180px] text-[var(--docs-muted-fg)] font-sans">
                {activeCategoryLabel}
              </span>
            </>
          )}
          {activeFileTitle && (
            <>
              <span aria-hidden="true">/</span>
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
          className="w-10 h-10 sm:w-auto sm:h-8 sm:px-2.5 rounded-lg inline-flex items-center justify-center gap-2 text-xs font-medium bg-[var(--docs-canvas-bg)] border border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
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
              audioOpen
                ? 'Close audio reader'
                : 'Listen to document (Kokoro AI)'
            }
            title="Listen to document (⌥L)"
            className={cn(
              'inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
              audioOpen
                ? 'bg-accent/15 text-accent-text font-semibold'
                : 'text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-black/5 dark:hover:bg-white/5'
            )}
          >
            <HiSpeakerWave aria-hidden="true" className="w-4 h-4" />
            <span className="hidden xl:inline">Listen</span>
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
            aria-pressed={zenMode}
            aria-label={
              zenMode ? 'Exit Zen focus mode' : 'Enter Zen focus mode'
            }
            title={zenMode ? 'Exit Zen Focus (\\)' : 'Zen Focus Mode (\\)'}
            className={cn(
              'hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
              zenMode
                ? 'bg-accent/15 text-accent-text'
                : 'text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-black/5 dark:hover:bg-white/5'
            )}
          >
            {zenMode ? (
              <HiArrowsPointingIn aria-hidden="true" className="w-4 h-4" />
            ) : (
              <HiArrowsPointingOut aria-hidden="true" className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            aria-label="Export current document to PDF"
            className="inline-flex items-center gap-1 h-8 px-2 rounded-lg text-xs font-medium text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-black/5 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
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
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-black/5 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
          >
            <HiQuestionMarkCircle aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>

        <div className="h-4 w-px bg-[var(--docs-border)] mx-0.5 hidden sm:block" />

        <div className="hidden sm:flex items-center gap-1.5">
          <ColorSchemePicker />
          <ThemeToggle />
        </div>

        {/* Mobile Secondary Reading Menu (< sm) */}
        <div ref={mobileMenuRef} className="relative sm:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-haspopup="menu"
            aria-label="More reading options"
            className="w-10 h-10 rounded-lg inline-flex items-center justify-center bg-[var(--docs-canvas-bg)] border border-[var(--docs-border)] text-[var(--docs-heading-fg)] hover:border-accent hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
          >
            <HiEllipsisHorizontal aria-hidden="true" className="w-5 h-5" />
          </button>

          {mobileMenuOpen && (
            <div
              role="menu"
              aria-label="Reading options"
              className="absolute right-0 top-11 w-68 max-w-[calc(100vw-1.25rem)] rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-[var(--docs-heading-fg)] shadow-2xl p-3 z-50 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--docs-border)]">
                <Link
                  href={portfolioHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-black/[0.04] dark:bg-white/5 text-[var(--docs-body-fg)]"
                >
                  <HiArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                  Portfolio
                </Link>
                <div className="flex items-center gap-1.5">
                  <ColorSchemePicker />
                  <ThemeToggle />
                </div>
              </div>

              {/* Mobile Typography Quick Controls */}
              <div className="space-y-1.5">
                <div className="text-[10.5px] font-mono uppercase tracking-wider text-[var(--docs-muted-fg)]">
                  Typeface & Size
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(['sans', 'serif', 'mono'] as const).map(
                    (fam: ReaderFontFamily) => (
                      <button
                        key={fam}
                        type="button"
                        onClick={() => onAppearanceChange({ fontFamily: fam })}
                        className={cn(
                          'py-1.5 rounded-lg text-xs font-semibold border capitalize',
                          appearance.fontFamily === fam
                            ? 'border-accent bg-accent/10 text-accent-text'
                            : 'border-[var(--docs-border)] text-[var(--docs-body-fg)]'
                        )}
                      >
                        {fam}
                      </button>
                    )
                  )}
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {FONT_SIZE_ORDER.map((sz, i) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onAppearanceChange({ fontSize: sz })}
                      className={cn(
                        'py-1 rounded-md text-[11px] font-mono font-semibold border',
                        appearance.fontSize === sz
                          ? 'bg-accent text-[var(--accent-foreground,#000)] border-accent'
                          : 'border-[var(--docs-border)] text-[var(--docs-muted-fg)]'
                      )}
                      title={FONT_SIZE_META[sz].label}
                    >
                      {i === 0 ? 'S' : i === 1 ? 'M' : i === 2 ? 'L' : 'XL'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {(['auto', 'sepia', 'dusk', 'oled'] as const).map(
                    (paper: ReaderPaperTheme) => (
                      <button
                        key={paper}
                        type="button"
                        onClick={() =>
                          onAppearanceChange({ paperTheme: paper })
                        }
                        className={cn(
                          'py-1 rounded-md text-[10.5px] font-medium border capitalize',
                          appearance.paperTheme === paper
                            ? 'border-accent bg-accent/10 text-accent-text font-semibold'
                            : 'border-[var(--docs-border)] text-[var(--docs-muted-fg)]'
                        )}
                      >
                        {paper === 'auto' ? 'Studio' : paper}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="h-px bg-[var(--docs-border)]" />

              <div className="space-y-0.5">
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={audioOpen}
                  onClick={() => {
                    onToggleAudio();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg flex items-center justify-between text-xs font-medium text-[var(--docs-body-fg)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <HiSpeakerWave
                      aria-hidden="true"
                      className="w-4 h-4 text-accent-text"
                    />
                    Listen (Kokoro AI)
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
                  role="menuitemcheckbox"
                  aria-checked={codeWrap}
                  onClick={() => {
                    onToggleCodeWrap();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg flex items-center justify-between text-xs font-medium text-[var(--docs-body-fg)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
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
                  role="menuitem"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onExportPdf();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-xs font-medium text-[var(--docs-body-fg)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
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
                  Code Syntax
                </span>
                <select
                  value={codeTheme}
                  aria-label="Code syntax theme"
                  onChange={(e) => {
                    onCodeThemeChange(e.target.value as CodeThemeId);
                    setMobileMenuOpen(false);
                  }}
                  className="h-7 px-2 rounded-lg text-xs font-medium bg-black/[0.04] dark:bg-white/10 border border-[var(--docs-border)] text-[var(--docs-heading-fg)]"
                >
                  {CODE_THEMES.map((t) => (
                    <option key={t.id} value={t.id}>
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
            'hidden lg:inline-flex w-8 h-8 items-center justify-center rounded-lg border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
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
}
