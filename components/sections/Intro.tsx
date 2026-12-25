import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { FiMail } from 'react-icons/fi';
import { SiLeetcode } from 'react-icons/si';
import type { Locale } from '@/app/i18n/settings';
import { IconButton, Tooltip } from '@/components/ui';
import { buildSocialLinks, formatFullName } from '@/lib/utils';
import { ContactLedger } from './ContactLedger';
import { ResumeDownloadButton } from './ResumeDownloadButton';
import type {
  IntroTranslations,
  DetailsTranslations,
  EducationTranslations,
} from '@/types';

const SOCIAL_ICONS = {
  github: FaGithub,
  linkedin: FaLinkedin,
  leetcode: SiLeetcode,
} as const;

interface IntroProps {
  intro: IntroTranslations;
  details: DetailsTranslations;
  education: EducationTranslations;
  locale: Locale;
}

export function Intro({ intro, details, education, locale }: IntroProps) {
  const fullName = formatFullName(intro.name.first, intro.name.last);
  const socialLinks = buildSocialLinks(intro.links);

  return (
    <section id="intro" className="scroll-mt-24">
      <div className="glass-card rounded-xl p-5 sm:p-6 md:p-7">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6 lg:gap-8">
          {/* Left: Editorial Dossier Typography + Actions */}
          <div className="flex-1 min-w-0 text-left">
            <p className="text-xs sm:text-sm font-sans font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              {intro.greeting}
            </p>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.03em] text-gray-900 dark:text-white mb-2 leading-[1.08] text-balance">
              {fullName}
            </h1>

            <p className="text-base sm:text-lg md:text-xl font-semibold text-accent-text mb-3 tracking-[-0.01em] text-balance">
              {intro.tagline}
            </p>

            <p className="text-gray-600 dark:text-gray-300 text-sm md:text-[15px] leading-[1.65] mb-5 max-w-[54ch] text-pretty">
              {intro.introduction}
            </p>

            {/* Primary Actions + Social Icon Buttons (Icon-Only with Instant Tooltips) */}
            <div className="flex flex-wrap items-center gap-2">
              <Tooltip label={intro.hireMe} align="left">
                <a
                  href={`mailto:${details.email.value}`}
                  aria-label={intro.hireMe}
                  className="w-11 h-11 sm:w-9 sm:h-9 brutal-btn brutal-btn-accent rounded-lg inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <FiMail aria-hidden="true" className="text-base" />
                </a>
              </Tooltip>

              <Tooltip label={intro.viewResume}>
                <ResumeDownloadButton
                  label={intro.viewResume}
                  locale={locale}
                  iconOnly
                  hideNativeTitle
                />
              </Tooltip>

              <div className="h-5 w-px bg-gray-200 dark:bg-white/10 mx-0.5" />

              {socialLinks.map(({ key, href, label }) => {
                const Icon = SOCIAL_ICONS[key];
                return (
                  <Tooltip key={label} label={label}>
                    <IconButton
                      href={href}
                      icon={<Icon aria-hidden="true" className="text-base" />}
                      aria-label={label}
                    />
                  </Tooltip>
                );
              })}
            </div>
          </div>

          {/* Right: Education & Contact Ledger + Avatar on the Far Right */}
          <ContactLedger
            details={details}
            education={education}
            fullName={fullName}
          />
        </div>

        {/* Bottom Ledger Bar */}
        <dl className="mt-6 pt-5 border-t border-gray-200/80 dark:border-white/10 grid grid-cols-3 gap-4 md:gap-8">
          {intro.stats.map((stat, idx) => (
            <div
              key={stat.label}
              className={
                idx > 0
                  ? 'border-l border-gray-200/80 dark:border-white/10 pl-4 md:pl-8'
                  : ''
              }
            >
              <dt className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-0.5">
                {stat.label}
              </dt>
              <dd className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white tracking-tight font-mono tabular-nums">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
