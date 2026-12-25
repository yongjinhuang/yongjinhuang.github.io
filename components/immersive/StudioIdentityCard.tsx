'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import {
  FiBookOpen,
  FiChevronDown,
  FiMail,
  FiMapPin,
  FiMessageSquare,
  FiPhone,
} from 'react-icons/fi';
import { SiLeetcode } from 'react-icons/si';
import type { Locale } from '@/app/i18n/settings';
import { ResumeDownloadButton } from '@/components/sections/ResumeDownloadButton';
import { CopyButton, IconButton, Tooltip } from '@/components/ui';
import { buildSocialLinks, cn, formatFullName, isCJK } from '@/lib/utils';
import type { Translations } from '@/types';

const SOCIAL_ICONS = {
  github: FaGithub,
  linkedin: FaLinkedin,
  leetcode: SiLeetcode,
} as const;

export interface StudioIdentityCardProps {
  readonly t: Translations;
  readonly locale: Locale;
  readonly hiddenOnMobileWhenZoomed: boolean;
}

export function StudioIdentityCard({
  t,
  locale,
  hiddenOnMobileWhenZoomed,
}: StudioIdentityCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  // Default expanded on desktop, compact on narrow mobile screens
  useEffect(() => {
    if (window.innerWidth < 640) {
      setExpanded(false);
    }
  }, []);

  const fullName = formatFullName(t.intro.name.first, t.intro.name.last);
  const socialLinks = buildSocialLinks(t.intro.links);
  const isZh = locale === 'zh';
  const schoolBadge = isCJK(t.education.university) ? '985 / 双一流' : null;
  const toggleLabel = expanded
    ? isZh
      ? '收起联系方式'
      : 'Hide contact details'
    : isZh
      ? '展开联系方式'
      : 'Show contact details';

  const contactRows: readonly {
    key: 'email' | 'phone' | 'wechat';
    label: string;
    value: string;
    icon: typeof FiMail;
    href?: string;
    sensitive: boolean;
  }[] = [
    {
      key: 'email',
      ...t.details.email,
      icon: FiMail,
      href: `mailto:${t.details.email.value}`,
      sensitive: false,
    },
    {
      key: 'phone',
      ...t.details.phone,
      icon: FiPhone,
      href: `tel:${t.details.phone.value}`,
      sensitive: true,
    },
    {
      key: 'wechat',
      ...t.details.wechat,
      icon: FiMessageSquare,
      sensitive: true,
    },
  ];

  const panelId = 'studio-contact-panel';

  return (
    <div
      className={cn(
        'absolute left-3 top-3 sm:left-5 sm:top-5 z-20 w-[min(20.5rem,calc(100vw-1.5rem))] immersive-glass rounded-2xl p-3.5 sm:p-4 transition-[opacity,visibility] duration-300 select-text',
        hiddenOnMobileWhenZoomed &&
          'invisible opacity-0 pointer-events-none lg:visible lg:opacity-100 lg:pointer-events-auto'
      )}
    >
      {/* Top Identity Row: Avatar + Name/Role + Collapse Chevron */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl overflow-hidden border border-[var(--card-border)] shrink-0 bg-white dark:bg-surface-darker">
            <Image
              src="/selfie.webp"
              alt={fullName}
              width={88}
              height={88}
              className="w-full h-full object-cover"
              priority
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold tracking-[-0.03em] text-gray-900 dark:text-white leading-tight truncate">
              {fullName}
            </h1>
            <p className="text-xs font-medium text-accent-text truncate mt-0.5">
              {t.intro.tagline}
            </p>
          </div>
        </div>

        <Tooltip label={toggleLabel} align="right">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-controls={panelId}
            aria-label={toggleLabel}
            className="w-8 h-8 rounded-lg border border-[var(--card-border)] bg-[var(--bg-card)] flex items-center justify-center text-gray-500 dark:text-gray-400 [@media(hover:hover)]:hover:border-accent/50 [@media(hover:hover)]:hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors shrink-0"
          >
            <FiChevronDown
              aria-hidden="true"
              className={cn(
                'w-3.5 h-3.5 transition-transform duration-200',
                !expanded && '-rotate-90'
              )}
            />
          </button>
        </Tooltip>
      </div>

      {/* Action Icon Row with Instant Custom Tooltips */}
      <div className="flex items-center gap-1.5 mt-3">
        <Tooltip label={t.intro.hireMe} align="left">
          <a
            href={`mailto:${t.details.email.value}`}
            aria-label={t.intro.hireMe}
            className="w-9 h-9 brutal-btn brutal-btn-accent rounded-lg inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <FiMail aria-hidden="true" className="w-3.5 h-3.5" />
          </a>
        </Tooltip>

        <Tooltip label={t.intro.viewResume}>
          <ResumeDownloadButton
            label={t.intro.viewResume}
            locale={locale}
            iconOnly
            hideNativeTitle
            className="!w-9 !h-9"
          />
        </Tooltip>

        {socialLinks.map(({ key, href, label }) => {
          const Icon = SOCIAL_ICONS[key];
          return (
            <Tooltip key={label} label={label}>
              <IconButton
                href={href}
                icon={<Icon className="text-sm" />}
                aria-label={label}
                className="!w-9 !h-9"
              />
            </Tooltip>
          );
        })}
      </div>

      {/* Collapsible Education & Important Contact Ledger */}
      <div
        id={panelId}
        className={cn(
          'grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out motion-reduce:transition-none',
          expanded
            ? 'grid-rows-[1fr] opacity-100 mt-3'
            : 'grid-rows-[0fr] opacity-0 mt-0 pointer-events-none'
        )}
      >
        <div
          className="overflow-hidden min-h-0 px-2.5 -mx-2.5 pb-1 -mb-1"
          inert={!expanded || undefined}
        >
          <dl className="pt-2.5 border-t border-gray-300/70 dark:border-white/10 divide-y divide-gray-200/70 dark:divide-white/[0.07] text-xs">
            {/* Education + Location Compact Row */}
            <div className="pb-2 flex items-center justify-between gap-2 min-w-0">
              <dt className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 min-w-0">
                <FiBookOpen
                  aria-hidden="true"
                  className="w-3.5 h-3.5 shrink-0"
                />
                <span className="font-medium text-gray-900 dark:text-white truncate">
                  {t.education.university}
                </span>
                {schoolBadge && (
                  <span className="px-1 py-0.5 text-[10px] font-mono font-semibold rounded bg-accent/12 text-accent-text border border-accent/25 leading-none shrink-0">
                    {schoolBadge}
                  </span>
                )}
              </dt>
              <dd className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400 shrink-0">
                <FiMapPin aria-hidden="true" className="w-3 h-3 shrink-0" />
                <span>{t.details.address.value}</span>
              </dd>
            </div>

            {/* Email / Phone / WeChat Rows */}
            {contactRows.map((item) => {
              const Icon = item.icon;
              const isShown = !item.sensitive || Boolean(revealed[item.key]);
              return (
                <div
                  key={item.key}
                  className="py-1.5 last:pb-0 flex items-center justify-between gap-2 min-w-0"
                >
                  <dt className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 shrink-0">
                    <Icon aria-hidden="true" className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </dt>
                  <dd className="flex items-center justify-end gap-1 min-w-0 text-gray-900 dark:text-white font-medium">
                    {!isShown ? (
                      <button
                        type="button"
                        aria-label={`${t.details.clickToReveal} (${item.label})`}
                        onClick={() =>
                          setRevealed((prev) => ({ ...prev, [item.key]: true }))
                        }
                        className="text-xs font-medium text-accent-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1"
                      >
                        {t.details.clickToReveal}
                      </button>
                    ) : (
                      <>
                        {item.href ? (
                          <a
                            href={item.href}
                            className="truncate font-mono text-[11.5px] [@media(hover:hover)]:hover:text-accent-text transition-colors"
                          >
                            {item.value}
                          </a>
                        ) : (
                          <span className="truncate font-mono text-[11.5px]">
                            {item.value}
                          </span>
                        )}
                        <CopyButton
                          value={item.value}
                          copyLabel={t.details.copyToClipboard}
                          copiedLabel={t.details.copied}
                        />
                      </>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    </div>
  );
}
