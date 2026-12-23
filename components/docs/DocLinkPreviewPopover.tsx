'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  HiClock,
  HiArrowsPointingOut,
  HiArrowUpRight,
  HiHashtag,
} from 'react-icons/hi2';
import type {
  FolderGlossary,
  InterviewFileMeta,
  VaultInfo,
  VaultMetaData,
} from '@/types';
import {
  getCachedDocContent,
  fetchDocContent,
  getCachedVaultManifest,
  loadVaultManifest,
  buildHeadingIdMap,
  nextCodeFenceState,
  stripMarkdownFormatting,
  getCachedFolderGlossary,
  parseFolderGlossary,
} from '@/lib/docs';
import { stripYamlFrontmatter } from '@/lib/docs/markdown-utils';
import {
  computeClampedPopoverPosition,
  supportsHoverPointer,
} from '@/lib/docs/popover-geometry';
import { VaultIconGlyph } from './VaultPicker';

const DOC_LINK_SELECTOR =
  'a[data-doc-link-vault][data-doc-link-slug], button[data-doc-link-vault][data-doc-link-slug]';

interface DocLinkPreviewPopoverProps {
  readonly vaults: readonly VaultInfo[];
  readonly vaultMeta: Readonly<Record<string, VaultMetaData>>;
  readonly currentVault: string;
  readonly canShowSplit: boolean;
  readonly onNavigateDoc: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
}

interface PreviewTarget {
  readonly vault: string;
  readonly vaultLabel: string;
  readonly categoryLabel: string;
  readonly file: InterviewFileMeta;
  readonly hash: string;
  readonly left: number;
  readonly top: number;
  readonly placeAbove: boolean;
}

function extractGlossaryPreviewExcerpt(
  glossary: FolderGlossary | null,
  targetHash: string
): { readonly sectionTitle: string | null; readonly excerpt: string } {
  if (!glossary) {
    return { sectionTitle: null, excerpt: '' };
  }

  if (targetHash.startsWith('term-')) {
    const entryId = targetHash.slice(5);
    const matched = glossary.entries.find((e) => e.id === entryId);
    if (matched) {
      return {
        sectionTitle: `${matched.term} (${matched.pos})`,
        excerpt: `${matched.enDef} · ${matched.zhDef}`,
      };
    }
  }

  const sampleTerms = glossary.entries
    .slice(0, 5)
    .map((e) => e.term)
    .join(', ');
  const excerpt = glossary.description
    ? glossary.description
    : `${glossary.entries.length} bilingual expressions — ${sampleTerms}${glossary.entries.length > 5 ? '…' : ''}`;

  return { sectionTitle: null, excerpt };
}

function extractPreviewExcerpt(
  markdown: string,
  targetHash: string
): { readonly sectionTitle: string | null; readonly excerpt: string } {
  const { body: withoutFrontmatter } = stripYamlFrontmatter(markdown);
  const lines = withoutFrontmatter.split('\n');

  let startIdx = 0;
  let sectionTitle: string | null = null;

  if (targetHash) {
    const idMap = buildHeadingIdMap(withoutFrontmatter);
    for (const [lineNum, slug] of idMap.entries()) {
      if (slug === targetHash) {
        startIdx = lineNum; // 0-indexed line right after the heading
        const headingLine = lines[lineNum - 1] ?? '';
        const hMatch = /^#{1,6}\s+(.+)$/.exec(headingLine);
        if (hMatch) {
          sectionTitle = stripMarkdownFormatting(hMatch[1]);
        }
        break;
      }
    }
  }

  let openFence: string | null = null;
  let inMath = false;
  const collected: string[] = [];
  let charTotal = 0;

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i];
    const nextFence = nextCodeFenceState(openFence, line);
    if (nextFence !== openFence) {
      openFence = nextFence;
      continue;
    }
    if (openFence !== null) continue;

    const trimmed = line.trim();

    if (trimmed.startsWith('$$')) {
      if (!trimmed.endsWith('$$') || trimmed === '$$') {
        inMath = !inMath;
      }
      continue;
    }
    if (inMath) continue;

    if (!trimmed || /^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      if (charTotal >= 110) break;
      continue;
    }

    // Skip top-level H1 or subsequent section headings once we have text
    if (/^#{1,6}\s+/.test(trimmed)) {
      if (i === 0 || !targetHash) {
        if (charTotal >= 80) break;
        continue;
      }
      if (charTotal > 0) break;
      continue;
    }

    // Skip markdown table alignment / raw cells
    if (trimmed.startsWith('|')) continue;

    const clean = stripMarkdownFormatting(
      trimmed
        .replace(/^>\s*/, '')
        .replace(/^[-*+]\s+\[[ xX]\]\s+/, '')
        .replace(/^[-*+]\s+/, '• ')
        .replace(/^\d+\.\s+/, '')
    );

    if (clean.length >= 4) {
      collected.push(clean);
      charTotal += clean.length;
      if (charTotal >= 240) break;
    }
  }

  const joined = collected.join(' ').replace(/\s+/g, ' ').trim();
  const excerpt =
    joined.length > 250 ? `${joined.slice(0, 247).trimEnd()}…` : joined;

  return { sectionTitle, excerpt };
}

export function DocLinkPreviewPopover({
  vaults,
  vaultMeta,
  currentVault,
  canShowSplit,
  onNavigateDoc,
}: DocLinkPreviewPopoverProps) {
  const [target, setTarget] = useState<PreviewTarget | null>(null);
  const [excerptData, setExcerptData] = useState<{
    readonly key: string;
    readonly sectionTitle: string | null;
    readonly excerpt: string;
  } | null>(null);

  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeAnchorRef = useRef<HTMLElement | null>(null);
  const pendingAnchorRef = useRef<HTMLElement | null>(null);
  const mountedRef = useRef(true);
  const popoverRef = useRef<HTMLDivElement>(null);
  const vaultsRef = useRef(vaults);
  const vaultMetaRef = useRef(vaultMeta);

  useEffect(() => {
    vaultsRef.current = vaults;
  }, [vaults]);

  useEffect(() => {
    vaultMetaRef.current = vaultMeta;
  }, [vaultMeta]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const clearTimers = useCallback(() => {
    pendingAnchorRef.current = null;
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const dismissNow = useCallback(() => {
    clearTimers();
    if (activeAnchorRef.current === null) return;
    activeAnchorRef.current = null;
    setTarget(null);
  }, [clearTimers]);

  const scheduleClose = useCallback(() => {
    pendingAnchorRef.current = null;
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (activeAnchorRef.current === null) return;
    if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      activeAnchorRef.current = null;
      setTarget(null);
    }, 180);
  }, []);

  const resolveLinkTarget = useCallback(
    (
      anchorEl: HTMLElement,
      overrideBundle?: VaultMetaData
    ): PreviewTarget | null => {
      const targetVault = anchorEl.getAttribute('data-doc-link-vault') ?? '';
      const rawSlug = anchorEl.getAttribute('data-doc-link-slug') ?? '';
      const hash = anchorEl.getAttribute('data-doc-link-hash') ?? '';
      if (!targetVault || !rawSlug) return null;

      const bundle =
        overrideBundle ??
        vaultMetaRef.current[targetVault] ??
        getCachedVaultManifest(targetVault);
      if (!bundle) return null;

      const lowerSlug = rawSlug.toLowerCase();
      const matchedFile =
        bundle.files.find((f) => f.slug === rawSlug) ??
        bundle.files.find((f) => f.slug.toLowerCase() === lowerSlug) ??
        bundle.files.find((f) =>
          f.slug.toLowerCase().endsWith(`/${lowerSlug}`)
        );

      if (!matchedFile) return null;

      const vaultLabel =
        vaultsRef.current.find((v) => v.name === targetVault)?.label ??
        targetVault;
      const categoryLabel =
        bundle.categories.find((c) => c.name === matchedFile.category)?.label ??
        matchedFile.category;

      const pos = computeClampedPopoverPosition({
        anchorRect: anchorEl.getBoundingClientRect(),
        popoverWidth: 340,
        popoverHeight: 248,
        gap: 8,
        margin: 12,
      });

      return {
        vault: targetVault,
        vaultLabel,
        categoryLabel,
        file: matchedFile,
        hash,
        left: pos.left,
        top: pos.top,
        placeAbove: pos.placement === 'above',
      };
    },
    []
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !supportsHoverPointer()) return;

    const handleMouseOver = (e: MouseEvent) => {
      const node = e.target instanceof HTMLElement ? e.target : null;
      if (!node) return;

      if (popoverRef.current?.contains(node)) {
        if (closeTimerRef.current !== null) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
        return;
      }

      const linkBtn = node.closest<HTMLElement>(DOC_LINK_SELECTOR);
      if (!linkBtn) return;

      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      if (
        activeAnchorRef.current === linkBtn ||
        pendingAnchorRef.current === linkBtn
      ) {
        return;
      }

      pendingAnchorRef.current = null;
      if (openTimerRef.current !== null) clearTimeout(openTimerRef.current);
      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null;
        if (!linkBtn.isConnected) return;

        const targetVault = linkBtn.getAttribute('data-doc-link-vault') ?? '';
        const existingBundle =
          vaultMetaRef.current[targetVault] ??
          getCachedVaultManifest(targetVault);

        if (existingBundle) {
          const resolved = resolveLinkTarget(linkBtn, existingBundle);
          if (resolved) {
            activeAnchorRef.current = linkBtn;
            setTarget(resolved);
          }
          return;
        }

        if (
          !targetVault ||
          !vaultsRef.current.some((v) => v.name === targetVault)
        ) {
          return;
        }

        pendingAnchorRef.current = linkBtn;
        void loadVaultManifest(targetVault)
          .then((loadedBundle) => {
            if (
              !mountedRef.current ||
              pendingAnchorRef.current !== linkBtn ||
              !linkBtn.isConnected
            ) {
              return;
            }
            pendingAnchorRef.current = null;
            const resolved = resolveLinkTarget(linkBtn, loadedBundle);
            if (resolved) {
              activeAnchorRef.current = linkBtn;
              setTarget(resolved);
            }
          })
          .catch(() => {
            if (pendingAnchorRef.current === linkBtn) {
              pendingAnchorRef.current = null;
            }
          });
      }, 250);
    };

    const handleMouseOut = (e: MouseEvent) => {
      const related =
        e.relatedTarget instanceof HTMLElement ? e.relatedTarget : null;
      if (
        related &&
        (popoverRef.current?.contains(related) ||
          (activeAnchorRef.current &&
            activeAnchorRef.current.contains(related)) ||
          (pendingAnchorRef.current &&
            pendingAnchorRef.current.contains(related)))
      ) {
        return;
      }

      const fromNode = e.target instanceof HTMLElement ? e.target : null;
      if (
        fromNode &&
        (popoverRef.current?.contains(fromNode) ||
          fromNode.closest(DOC_LINK_SELECTOR))
      ) {
        scheduleClose();
      }
    };

    const handleViewportChange = (e?: Event) => {
      if (
        e &&
        e.target instanceof Node &&
        popoverRef.current?.contains(e.target)
      ) {
        return;
      }
      dismissNow();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissNow();
    };

    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseout', handleMouseOut);
    window.addEventListener('scroll', handleViewportChange, {
      capture: true,
      passive: true,
    });
    window.addEventListener('resize', handleViewportChange, {
      passive: true,
    });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimers();
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      window.removeEventListener('scroll', handleViewportChange, {
        capture: true,
      });
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [resolveLinkTarget, scheduleClose, clearTimers, dismissNow]);

  useEffect(() => {
    if (!target) return;
    const reqKey = `${target.vault}:${target.file.slug}#${target.hash}`;

    if (target.file.kind === 'glossary') {
      const cachedGlossary = getCachedFolderGlossary(
        target.vault,
        target.file.category,
        target.file.slug
      );
      if (cachedGlossary) {
        const parsed = extractGlossaryPreviewExcerpt(
          cachedGlossary,
          target.hash
        );
        setExcerptData({ key: reqKey, ...parsed });
        return;
      }
    }

    const parseForTarget = (rawText: string) =>
      target.file.kind === 'glossary'
        ? extractGlossaryPreviewExcerpt(
            getCachedFolderGlossary(
              target.vault,
              target.file.category,
              target.file.slug
            ) ?? parseFolderGlossary(rawText, target.file.category),
            target.hash
          )
        : extractPreviewExcerpt(rawText, target.hash);

    const cached = getCachedDocContent(target.vault, target.file.slug);
    if (cached !== undefined) {
      const parsed = parseForTarget(cached);
      setExcerptData({ key: reqKey, ...parsed });
      return;
    }

    let cancelled = false;
    fetchDocContent(target.vault, target.file)
      .then((rawText) => {
        if (cancelled) return;
        const parsed = parseForTarget(rawText);
        setExcerptData({ key: reqKey, ...parsed });
      })
      .catch(() => {
        if (!cancelled) {
          setExcerptData({ key: reqKey, sectionTitle: null, excerpt: '' });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [target]);

  if (!target) return null;

  const targetKey = `${target.vault}:${target.file.slug}#${target.hash}`;
  const readyExcerpt = excerptData?.key === targetKey ? excerptData : null;
  const canSplitHere = canShowSplit && target.vault === currentVault;

  return (
    <div
      ref={popoverRef}
      data-docs-ui="true"
      role="dialog"
      aria-label={`Preview of ${target.file.title}`}
      style={{
        left: `${target.left}px`,
        top: `${target.top}px`,
      }}
      className={`fixed z-[80] w-[340px] max-w-[calc(100vw-1.5rem)] rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)]/98 backdrop-blur-md shadow-2xl p-3.5 font-sans text-[var(--docs-heading-fg)] ${
        target.placeAbove ? '-translate-y-full' : ''
      }`}
    >
      {/* Vault & Category Kicker */}
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--docs-muted-fg)] mb-1.5">
        <span className="inline-flex items-center gap-1.5 min-w-0 font-medium">
          <VaultIconGlyph
            vaultName={target.vault}
            className="w-3.5 h-3.5 text-accent-text shrink-0"
          />
          <span className="truncate">{target.categoryLabel}</span>
        </span>
        {target.file.readingMinutes > 0 && (
          <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums shrink-0">
            <HiClock aria-hidden="true" className="w-3.5 h-3.5" />
            {target.file.readingMinutes}m
          </span>
        )}
      </div>

      {/* Document Title */}
      <div className="text-sm font-bold leading-snug line-clamp-2 mb-1.5 text-balance">
        {target.file.title}
      </div>

      {/* Deep-linked Section Badge */}
      {readyExcerpt?.sectionTitle && (
        <div className="inline-flex items-center gap-1 px-2 py-0.5 mb-1.5 rounded-md bg-accent/10 text-accent-text text-xs font-mono font-semibold max-w-full">
          <HiHashtag aria-hidden="true" className="w-3 h-3 shrink-0" />
          <span className="truncate">{readyExcerpt.sectionTitle}</span>
        </div>
      )}

      {/* Excerpt Body */}
      {readyExcerpt === null ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading preview"
          className="space-y-1.5 py-1.5 mb-2 animate-pulse"
        >
          <div className="h-3 rounded bg-black/10 dark:bg-white/10 w-11/12" />
          <div className="h-3 rounded bg-black/10 dark:bg-white/10 w-4/5" />
        </div>
      ) : readyExcerpt.excerpt ? (
        <p className="text-xs leading-relaxed text-[var(--docs-muted-fg)] line-clamp-3 mb-2.5 text-pretty">
          {readyExcerpt.excerpt}
        </p>
      ) : null}

      {/* Quick Actions */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--docs-border)]">
        <span className="text-xs font-mono text-[var(--docs-muted-fg)] truncate">
          {target.vaultLabel}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {canSplitHere && (
            <button
              type="button"
              onClick={() => {
                dismissNow();
                onNavigateDoc(target.file.slug, {
                  vault: target.vault,
                  hash: target.hash || undefined,
                  split: true,
                });
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent hover:text-accent-text transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              title="Open side-by-side in Split View"
            >
              <HiArrowsPointingOut aria-hidden="true" className="w-3.5 h-3.5" />
              <span>Split</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              dismissNow();
              onNavigateDoc(target.file.slug, {
                vault: target.vault,
                hash: target.hash || undefined,
              });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-accent text-accent-foreground hover:opacity-90 transition-[opacity,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1"
          >
            <span>Open</span>
            <HiArrowUpRight aria-hidden="true" className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
