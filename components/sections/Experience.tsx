'use client';

import { Fragment, useState } from 'react';
import Image from 'next/image';
import { FiExternalLink } from 'react-icons/fi';
import { HiChevronDown } from 'react-icons/hi2';
import { CollapsibleSection, Card } from '@/components/ui';
import { tokenizeInlineMarkdown } from '@/lib/inline-markdown';
import { cn, isCJK } from '@/lib/utils';
import type {
  ExperienceTranslations,
  CompanyExperienceTranslations,
} from '@/types';

interface ExperienceProps {
  experience: ExperienceTranslations;
}

function InlineMarkdown({ text }: { readonly text: string }) {
  return (
    <>
      {tokenizeInlineMarkdown(text).map((token, idx) => {
        switch (token.type) {
          case 'link':
            return (
              <a
                key={idx}
                href={token.href}
                target="_blank"
                rel="noopener noreferrer"
                className="break-words text-accent font-medium underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
              >
                {token.label}
              </a>
            );
          case 'bold':
            return (
              <strong key={idx} className="font-semibold text-accent">
                {token.value}
              </strong>
            );
          case 'code':
            return (
              <code
                key={idx}
                className="break-words rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[0.84em] text-gray-800 dark:bg-white/10 dark:text-gray-100"
              >
                {token.value}
              </code>
            );
          case 'text':
            return <Fragment key={idx}>{token.value}</Fragment>;
        }
      })}
    </>
  );
}

function ExperienceCard({
  id,
  exp,
  isCurrent,
  currentLabel,
  isZh,
}: {
  readonly id: string;
  readonly exp: CompanyExperienceTranslations;
  readonly isCurrent: boolean;
  readonly currentLabel: string;
  readonly isZh: boolean;
}) {
  const [isExpanded, setIsExpanded] = useState(true);
  const detailsId = `experience-${id}-details`;
  const techItems = exp.techStack
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const toggleAriaLabel = isZh
    ? isExpanded
      ? `收起 ${exp.name} 详情`
      : `展开 ${exp.name} 详情`
    : isExpanded
      ? `Collapse ${exp.name} details`
      : `Expand ${exp.name} details`;

  const toggleTitle = isZh
    ? isExpanded
      ? '收起详情'
      : '展开详情'
    : isExpanded
      ? 'Collapse details'
      : 'Expand details';

  return (
    <Card
      variant={isCurrent ? 'accent' : 'default'}
      className={cn(
        'relative overflow-hidden p-5 sm:p-6 md:p-7',
        isCurrent && 'border-l-4 !border-l-accent'
      )}
    >
      <div className="grid grid-cols-1 md:grid-cols-12 md:gap-x-8 items-start">
        {/* Left Column: Tenure, Company Identity & Stack */}
        <div
          className={cn(
            'flex flex-col gap-3',
            isExpanded
              ? 'md:col-span-4 md:border-r md:border-gray-200/80 md:dark:border-white/10 md:pr-6'
              : 'md:col-span-12'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <time className="text-xs font-mono font-medium text-accent tracking-tight">
                {exp.period}
              </time>
              {isCurrent && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold bg-accent/15 text-accent border border-accent/30 rounded-full">
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-accent"
                  />
                  {currentLabel}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-expanded={isExpanded}
              aria-controls={detailsId}
              aria-label={toggleAriaLabel}
              title={toggleTitle}
              className="w-7 h-7 rounded-md border border-gray-200 dark:border-white/15 bg-white/80 dark:bg-white/5 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors shrink-0"
            >
              <HiChevronDown
                aria-hidden="true"
                className={cn(
                  'w-3.5 h-3.5 transition-transform duration-200',
                  !isExpanded && '-rotate-90'
                )}
              />
            </button>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl border border-gray-200 dark:border-white/15 overflow-hidden flex-shrink-0 bg-white p-1">
              <Image
                width={44}
                height={44}
                src={exp.logoUrl}
                alt={`${exp.name} logo`}
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base md:text-lg font-bold text-gray-900 dark:text-white leading-snug tracking-[-0.015em] text-balance">
                <a
                  href={exp.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 break-words transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded group/link"
                >
                  <span>{exp.name}</span>
                  <FiExternalLink
                    aria-hidden="true"
                    className="w-3.5 h-3.5 flex-shrink-0 text-gray-400 dark:text-gray-500 transition-transform duration-200 group-hover/link:text-accent group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                  />
                </a>
              </h3>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300 mt-0.5">
                {exp.position}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {techItems.map((tech) => (
              <span
                key={tech}
                className="border border-gray-200/90 bg-gray-100/80 px-2.5 py-0.5 font-mono text-[11.5px] font-medium text-gray-700 dark:border-white/10 dark:bg-white/5 dark:text-gray-300 rounded"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        {/* Right Column: Engineering Impact (Collapsible) */}
        <div
          id={detailsId}
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
            isExpanded
              ? 'md:col-span-8 grid-rows-[1fr] opacity-100'
              : 'md:col-span-12 grid-rows-[0fr] opacity-0 pointer-events-none'
          )}
        >
          <div
            className="overflow-hidden min-h-0"
            inert={!isExpanded || undefined}
          >
            <ul className="space-y-3 pt-5 md:pt-0">
              {exp.responsibilities.map((responsibility, respIndex) => (
                <li
                  key={respIndex}
                  className="flex items-start gap-3 text-[14.5px] md:text-[15px] leading-[1.7] text-gray-700 dark:text-gray-200 max-w-[68ch]"
                >
                  <span
                    aria-hidden="true"
                    className="flex-shrink-0 w-1.5 h-1.5 mt-2.5 bg-accent rounded-full"
                  />
                  <div className="min-w-0 flex-1">
                    <InlineMarkdown text={responsibility} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function Experience({ experience }: ExperienceProps) {
  const experiences = Object.entries(experience.company).map(([id, data]) => ({
    id,
    data,
  }));

  const isZh = isCJK(experience.title);

  return (
    <CollapsibleSection
      id="experience"
      tagline={experience.tagline}
      title={experience.title}
    >
      <div className="space-y-4 md:space-y-5 max-w-6xl mx-auto w-full">
        {experiences.map(({ id, data: exp }) => (
          <ExperienceCard
            key={id}
            id={id}
            exp={exp}
            isCurrent={/present|至今/i.test(exp.period)}
            currentLabel={experience.currentBadge}
            isZh={isZh}
          />
        ))}
      </div>
    </CollapsibleSection>
  );
}
