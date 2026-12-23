import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { SiLeetcode } from 'react-icons/si';
import { buildSocialLinks } from '@/lib/utils';
import type { FooterTranslations, LinksTranslations } from '@/types';

interface FooterProps {
  readonly footer: FooterTranslations;
  readonly links: LinksTranslations;
}

const SOCIAL_ICONS = {
  github: FaGithub,
  linkedin: FaLinkedin,
  leetcode: SiLeetcode,
} as const;

export function Footer({ footer, links }: FooterProps) {
  const year = new Date().getFullYear();
  const socialLinks = buildSocialLinks(links);

  return (
    <footer className="border-t border-gray-200/80 dark:border-white/10 py-8 mt-8">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-6">
        <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
          <span className="text-accent-text font-mono font-bold tabular-nums">
            {year}
          </span>
          <span className="mx-2 text-gray-300 dark:text-white/20">/</span>
          <span>{footer.name}</span>
        </p>

        <div className="flex items-center gap-2">
          {socialLinks.map(({ key, href, label }) => {
            const Icon = SOCIAL_ICONS[key];
            return (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg bg-[var(--bg-card)] border border-[var(--card-border)] flex items-center justify-center text-gray-500 dark:text-gray-400 [@media(hover:hover)]:hover:border-accent/50 [@media(hover:hover)]:hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-colors duration-200"
              >
                <Icon aria-hidden="true" className="text-base" />
              </a>
            );
          })}
        </div>
      </div>
    </footer>
  );
}
