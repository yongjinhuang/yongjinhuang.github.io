'use client';

import { memo, useCallback, useState, useRef } from 'react';
import type { IconType } from 'react-icons';
import {
  HiAcademicCap,
  HiArchiveBox,
  HiBeaker,
  HiBookOpen,
  HiCheck,
  HiChevronDown,
  HiCommandLine,
  HiCpuChip,
  HiCubeTransparent,
  HiLightBulb,
  HiRocketLaunch,
  HiServerStack,
  HiShieldCheck,
  HiSun,
  HiVideoCamera,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import {
  getCachedVaultManifest,
  loadVaultManifest,
  prefetchDocContent,
  prefetchVaultManifest,
} from '@/lib/docs/content-loader';
import { useDismissablePopover } from '@/lib/docs/hooks/useDismissablePopover';
import type { VaultInfo } from '@/types';

const VAULT_ICONS: Record<string, IconType> = {
  interviews: HiAcademicCap,
  'mental-model': HiCubeTransparent,
  'ai-agents': HiCpuChip,
  'systems-and-security': HiShieldCheck,
  'backend-cloud': HiServerStack,
  'developer-craft': HiCommandLine,
  'product-growth': HiRocketLaunch,
  'frontier-tech': HiBeaker,
  'sciences-and-arts': HiLightBulb,
  'life-wellness': HiSun,
  'creator-studio': HiVideoCamera,
  blog: HiBookOpen,
};

export function VaultIconGlyph({
  vaultName,
  className,
}: {
  readonly vaultName?: string;
  readonly className?: string;
}) {
  const Icon = (vaultName ? VAULT_ICONS[vaultName] : undefined) ?? HiArchiveBox;
  return <Icon aria-hidden="true" className={className} />;
}

interface VaultPickerProps {
  readonly vaults: readonly VaultInfo[];
  readonly currentVault: string;
  readonly vaultDocCounts?: Readonly<Record<string, number>>;
  readonly onChange: (vaultName: string) => void;
}

export const VaultPicker = memo(function VaultPicker({
  vaults,
  currentVault,
  vaultDocCounts,
  onChange,
}: VaultPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const handleClose = useCallback(() => setIsOpen(false), []);

  useDismissablePopover({
    isOpen,
    containerRef,
    triggerRef: buttonRef,
    onClose: handleClose,
    stopEscapePropagation: true,
  });

  const activeVault = vaults.find((v) => v.name === currentVault) ?? vaults[0];
  const activeCount = activeVault ? vaultDocCounts?.[activeVault.name] : null;

  const warmVault = useCallback((vaultName: string) => {
    const cached = getCachedVaultManifest(vaultName);
    if (cached) {
      prefetchDocContent(vaultName, cached.files[0]);
      return;
    }
    void loadVaultManifest(vaultName)
      .then((loaded) => {
        prefetchDocContent(vaultName, loaded.files[0]);
      })
      .catch(() => {
        // Ignore background warm errors
      });
  }, []);

  const focusOptionAt = (idx: number) => {
    if (vaults.length === 0) return;
    const wrapped = (idx + vaults.length) % vaults.length;
    optionsRef.current[wrapped]?.focus();
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between gap-1.5 mb-1.5 px-1">
        <span className="min-w-0 inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--docs-muted-fg)]">
          <HiArchiveBox
            aria-hidden="true"
            className="w-3.5 h-3.5 text-accent-text shrink-0"
          />
          <span className="truncate">Knowledge vault</span>
        </span>
        {typeof activeCount === 'number' && (
          <span className="hidden @[220px]/sidebar:inline shrink-0 text-[10px] font-mono tabular-nums text-[var(--docs-muted-fg)]/80">
            {vaults.length} vaults
          </span>
        )}
      </div>

      <button
        ref={buttonRef}
        type="button"
        title={activeVault?.label ?? currentVault}
        onClick={() => {
          setIsOpen((prev) => {
            const nextOpen = !prev;
            if (nextOpen) {
              for (const v of vaults) {
                if (v.name !== currentVault) {
                  prefetchVaultManifest(v.name);
                }
              }
            }
            return nextOpen;
          });
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setIsOpen(true);
            const activeIdx = Math.max(
              0,
              vaults.findIndex((v) => v.name === currentVault)
            );
            setTimeout(() => focusOptionAt(activeIdx), 0);
          }
        }}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`Current vault: ${activeVault?.label ?? currentVault}`}
        className={cn(
          'w-full min-h-11 lg:min-h-0 px-2.5 py-2 rounded-lg flex items-center gap-2 text-left',
          'bg-[var(--docs-canvas-bg)]',
          'border active:scale-[0.985] transition-[transform,border-color,background-color] duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
          isOpen
            ? 'border-accent'
            : 'border-[var(--docs-border)] hover:border-accent/60'
        )}
      >
        <span
          aria-hidden="true"
          className="w-6 h-6 rounded-lg bg-accent/15 text-accent-text border border-accent/30 flex items-center justify-center shrink-0"
        >
          <VaultIconGlyph
            vaultName={activeVault?.name}
            className="w-3.5 h-3.5"
          />
        </span>

        <span className="flex-1 min-w-0">
          <span className="block text-xs font-bold text-[var(--docs-heading-fg)] truncate">
            {activeVault?.label ?? currentVault}
          </span>
        </span>

        {typeof activeCount === 'number' && (
          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold tabular-nums bg-black/[0.05] dark:bg-white/10 text-[var(--docs-muted-fg)] shrink-0">
            {activeCount}
          </span>
        )}

        <HiChevronDown
          aria-hidden="true"
          className={cn(
            'w-3.5 h-3.5 text-[var(--docs-muted-fg)] shrink-0 transition-transform duration-200',
            isOpen && 'rotate-180 text-accent-text'
          )}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Select documentation vault"
          className="absolute left-0 top-full mt-2 z-50 min-w-[232px] w-full rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] shadow-xl p-1.5 max-h-80 overflow-y-auto overscroll-contain scrollbar-thin origin-top"
        >
          <div className="space-y-0.5">
            {vaults.map((v, idx) => {
              const isSelected = v.name === currentVault;
              const count = vaultDocCounts?.[v.name];

              return (
                <button
                  key={v.name}
                  ref={(el) => {
                    optionsRef.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => warmVault(v.name)}
                  onFocus={() => warmVault(v.name)}
                  onClick={() => {
                    onChange(v.name);
                    setIsOpen(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      focusOptionAt(idx + 1);
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      focusOptionAt(idx - 1);
                    } else if (e.key === 'Home') {
                      e.preventDefault();
                      focusOptionAt(0);
                    } else if (e.key === 'End') {
                      e.preventDefault();
                      focusOptionAt(vaults.length - 1);
                    }
                  }}
                  className={cn(
                    'w-full min-h-11 lg:min-h-0 px-2.5 py-2.5 lg:py-2 rounded-lg flex items-center gap-2.5 text-left text-xs transition-colors duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    isSelected
                      ? 'bg-accent/12 text-accent-text font-bold'
                      : 'text-[var(--docs-body-fg)] font-medium hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--docs-heading-fg)]'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'w-6 h-6 rounded-md flex items-center justify-center shrink-0 border transition-colors',
                      isSelected
                        ? 'bg-accent text-accent-foreground border-black/20 dark:border-white/25'
                        : 'bg-black/[0.04] dark:bg-white/5 text-[var(--docs-muted-fg)] border-[var(--docs-border)]'
                    )}
                  >
                    <VaultIconGlyph
                      vaultName={v.name}
                      className="w-3.5 h-3.5"
                    />
                  </span>

                  <span className="flex-1 truncate">{v.label}</span>

                  {typeof count === 'number' && (
                    <span
                      className={cn(
                        'text-[10px] font-mono tabular-nums shrink-0',
                        isSelected
                          ? 'text-accent-text font-semibold'
                          : 'text-[var(--docs-muted-fg)]/80'
                      )}
                    >
                      {count}
                    </span>
                  )}

                  {isSelected && (
                    <HiCheck
                      aria-hidden="true"
                      className="w-3.5 h-3.5 text-accent-text shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
});
